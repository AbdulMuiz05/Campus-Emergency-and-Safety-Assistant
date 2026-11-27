import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { app, auth, createUser, login, resetDb, sampleLocation } from './helpers';

describe('Emergency requests', () => {
  beforeEach(async () => {
    await resetDb();
  });

  async function setup() {
    await createUser({ name: 'Student A', email: 'a@campus.edu', password: 'Student@123' });
    await createUser({ name: 'Student B', email: 'b@campus.edu', password: 'Student@123' });
    await createUser({
      name: 'Security One',
      email: 'sec@campus.edu',
      password: 'Security@123',
      role: 'security',
    });
    return {
      studentToken: await login('a@campus.edu', 'Student@123'),
      otherStudentToken: await login('b@campus.edu', 'Student@123'),
      staffToken: await login('sec@campus.edu', 'Security@123'),
    };
  }

  const payload = {
    type: 'fire',
    severity: 'high',
    description: 'Smoke on the second floor',
    location: sampleLocation,
  };

  it('creates an emergency, notifies staff, and enforces ownership', async () => {
    const { studentToken, otherStudentToken, staffToken } = await setup();

    const created = await request(app())
      .post('/api/emergencies')
      .set(auth(studentToken))
      .send(payload);
    expect(created.status).toBe(201);
    expect(created.body.data.referenceId).toMatch(/^EMS-\d{5}$/);
    expect(created.body.data.status).toBe('submitted');

    const id = created.body.data.id;
    const mine = await request(app()).get('/api/emergencies/mine').set(auth(studentToken));
    expect(mine.status).toBe(200);
    expect(mine.body.data).toHaveLength(1);

    const forbidden = await request(app()).get(`/api/emergencies/${id}`).set(auth(otherStudentToken));
    expect(forbidden.status).toBe(403);

    const staffView = await request(app()).get(`/api/emergencies/${id}`).set(auth(staffToken));
    expect(staffView.status).toBe(200);

    const staffList = await request(app()).get('/api/emergencies').set(auth(staffToken));
    expect(staffList.status).toBe(200);
    expect(staffList.body.meta.total).toBe(1);

    const studentList = await request(app()).get('/api/emergencies').set(auth(studentToken));
    expect(studentList.status).toBe(403);
  });

  it('validates emergency payloads', async () => {
    const { studentToken } = await setup();
    const res = await request(app())
      .post('/api/emergencies')
      .set(auth(studentToken))
      .send({ type: 'fire', severity: 'high' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('lets staff advance status and assign a responder', async () => {
    const { studentToken, staffToken } = await setup();
    const created = await request(app())
      .post('/api/emergencies')
      .set(auth(studentToken))
      .send(payload);
    const id = created.body.data.id;

    const denied = await request(app())
      .patch(`/api/emergencies/${id}/status`)
      .set(auth(studentToken))
      .send({ status: 'received' });
    expect(denied.status).toBe(403);

    const received = await request(app())
      .patch(`/api/emergencies/${id}/status`)
      .set(auth(staffToken))
      .send({ status: 'received', note: 'Control room notified' });
    expect(received.status).toBe(200);
    expect(received.body.data.status).toBe('received');

    const assigned = await request(app())
      .patch(`/api/emergencies/${id}/status`)
      .set(auth(staffToken))
      .send({ status: 'assigned' });
    expect(assigned.status).toBe(200);
    expect(assigned.body.data.assignedTo.name).toBe('Security One');

    const backwards = await request(app())
      .patch(`/api/emergencies/${id}/status`)
      .set(auth(staffToken))
      .send({ status: 'submitted' });
    expect(backwards.status).toBe(400);
  });

  it('allows the owner to cancel only before assignment', async () => {
    const { studentToken, staffToken } = await setup();
    const first = await request(app()).post('/api/emergencies').set(auth(studentToken)).send(payload);
    const cancel = await request(app())
      .post(`/api/emergencies/${first.body.data.id}/cancel`)
      .set(auth(studentToken));
    expect(cancel.status).toBe(200);
    expect(cancel.body.data.status).toBe('cancelled');

    const second = await request(app()).post('/api/emergencies').set(auth(studentToken)).send(payload);
    await request(app())
      .post(`/api/emergencies/${second.body.data.id}/assign`)
      .set(auth(staffToken))
      .send({});
    const lateCancel = await request(app())
      .post(`/api/emergencies/${second.body.data.id}/cancel`)
      .set(auth(studentToken));
    expect(lateCancel.status).toBe(400);
  });

  it('supports messaging between student and staff', async () => {
    const { studentToken, staffToken } = await setup();
    const created = await request(app()).post('/api/emergencies').set(auth(studentToken)).send(payload);
    const id = created.body.data.id;

    const message = await request(app())
      .post(`/api/emergencies/${id}/messages`)
      .set(auth(staffToken))
      .send({ message: 'Security is on the way.' });
    expect(message.status).toBe(200);
    expect(message.body.data).toHaveLength(1);

    const reply = await request(app())
      .post(`/api/emergencies/${id}/messages`)
      .set(auth(studentToken))
      .send({ message: 'Thank you, I am at the north stairwell.' });
    expect(reply.status).toBe(200);
    expect(reply.body.data).toHaveLength(2);
  });
});
