import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { app, auth, createUser, login, resetDb } from './helpers';

describe('Lost & Found, search and claims', () => {
  beforeEach(async () => {
    await resetDb();
  });

  async function setup() {
    await createUser({ name: 'Reporter', email: 'reporter@campus.edu', password: 'Student@123' });
    await createUser({ name: 'Claimant', email: 'claimant@campus.edu', password: 'Student@123' });
    await createUser({
      name: 'Admin User',
      email: 'admin@campus.edu',
      password: 'Admin@123',
      role: 'admin',
    });
    return {
      reporterToken: await login('reporter@campus.edu', 'Student@123'),
      claimantToken: await login('claimant@campus.edu', 'Student@123'),
      adminToken: await login('admin@campus.edu', 'Admin@123'),
    };
  }

  const itemPayload = {
    type: 'found',
    name: 'Black wallet',
    category: 'accessories',
    description: 'Black leather wallet found near the main gate.',
    color: 'Black',
    location: 'Main Gate',
    occurredAt: new Date().toISOString(),
  };

  it('creates a found item that is searchable and filterable', async () => {
    const { reporterToken } = await setup();

    const created = await request(app())
      .post('/api/lost-found')
      .set(auth(reporterToken))
      .send(itemPayload);
    expect(created.status).toBe(201);
    expect(created.body.data.referenceId).toMatch(/^LF-\d{5}$/);

    const search = await request(app())
      .get('/api/lost-found?search=wallet&type=found')
      .set(auth(reporterToken));
    expect(search.status).toBe(200);
    expect(search.body.meta.total).toBe(1);

    const mismatch = await request(app())
      .get('/api/lost-found?search=wallet&category=electronics')
      .set(auth(reporterToken));
    expect(mismatch.body.meta.total).toBe(0);
  });

  it('runs the claim workflow with verification and approval', async () => {
    const { reporterToken, claimantToken, adminToken } = await setup();
    const created = await request(app())
      .post('/api/lost-found')
      .set(auth(reporterToken))
      .send(itemPayload);
    const itemId = created.body.data.id;

    const ownClaim = await request(app())
      .post(`/api/lost-found/${itemId}/claims`)
      .set(auth(reporterToken))
      .send({ message: 'This is my own item, claiming it.', answer: 'Black' });
    expect(ownClaim.status).toBe(400);

    const claim = await request(app())
      .post(`/api/lost-found/${itemId}/claims`)
      .set(auth(claimantToken))
      .send({ message: 'This wallet is mine, my student card is inside.', answer: 'STU-2022-0142' });
    expect(claim.status).toBe(201);

    const duplicate = await request(app())
      .post(`/api/lost-found/${itemId}/claims`)
      .set(auth(claimantToken))
      .send({ message: 'Submitting again for the same wallet.', answer: 'Black' });
    expect(duplicate.status).toBe(409);

    const item = await request(app()).get(`/api/lost-found/${itemId}`).set(auth(claimantToken));
    expect(item.body.data.status).toBe('claim_requested');
    expect(item.body.data.myClaim.status).toBe('pending');

    const studentClaims = await request(app()).get('/api/claims').set(auth(claimantToken));
    expect(studentClaims.status).toBe(403);

    const adminClaims = await request(app()).get('/api/claims').set(auth(adminToken));
    expect(adminClaims.status).toBe(200);
    expect(adminClaims.body.meta.total).toBe(1);

    const review = await request(app())
      .patch(`/api/claims/${claim.body.data.id}/review`)
      .set(auth(adminToken))
      .send({ status: 'approved', note: 'Student ID verified at the desk' });
    expect(review.status).toBe(200);
    expect(review.body.data.status).toBe('approved');

    const returned = await request(app()).get(`/api/lost-found/${itemId}`).set(auth(claimantToken));
    expect(returned.body.data.status).toBe('returned');

    const secondReview = await request(app())
      .patch(`/api/claims/${claim.body.data.id}/review`)
      .set(auth(adminToken))
      .send({ status: 'approved' });
    expect(secondReview.status).toBe(400);
  });

  it('only lets the reporter or admin edit an item', async () => {
    const { reporterToken, claimantToken, adminToken } = await setup();
    const created = await request(app())
      .post('/api/lost-found')
      .set(auth(reporterToken))
      .send(itemPayload);
    const itemId = created.body.data.id;

    const denied = await request(app())
      .patch(`/api/lost-found/${itemId}`)
      .set(auth(claimantToken))
      .send({ name: 'Hijacked item' });
    expect(denied.status).toBe(403);

    const allowed = await request(app())
      .patch(`/api/lost-found/${itemId}`)
      .set(auth(reporterToken))
      .send({ description: 'Updated description for the wallet.' });
    expect(allowed.status).toBe(200);

    const adminEdit = await request(app())
      .patch(`/api/lost-found/${itemId}`)
      .set(auth(adminToken))
      .send({ currentLocation: 'Security Office' });
    expect(adminEdit.status).toBe(200);
    expect(adminEdit.body.data.currentLocation).toBe('Security Office');
  });
});
