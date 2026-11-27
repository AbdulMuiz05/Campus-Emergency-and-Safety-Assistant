import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { app, auth, createUser, login, resetDb } from './helpers';

describe('Authentication & authorization', () => {
  beforeEach(async () => {
    await resetDb();
  });

  it('registers a new student and returns a token', async () => {
    const res = await request(app())
      .post('/api/auth/register')
      .send({
        name: 'Test Student',
        email: 'new.student@campus.edu',
        password: 'Student@123',
        studentId: 'STU-2024-0001',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.email).toBe('new.student@campus.edu');
    expect(res.body.data.user.role).toBe('student');
    expect(res.body.data.user.passwordHash).toBeUndefined();
  });

  it('rejects duplicate emails and weak passwords', async () => {
    const payload = {
      name: 'Test Student',
      email: 'duplicate@campus.edu',
      password: 'Student@123',
    };
    await request(app()).post('/api/auth/register').send(payload).expect(201);

    const duplicate = await request(app()).post('/api/auth/register').send(payload);
    expect(duplicate.status).toBe(409);

    const weak = await request(app())
      .post('/api/auth/register')
      .send({ name: 'Weak', email: 'weak@campus.edu', password: 'short' });
    expect(weak.status).toBe(400);
    expect(weak.body.details).toBeDefined();
  });

  it('logs in, rejects bad credentials, and protects /me', async () => {
    await createUser({ email: 'login@campus.edu', password: 'Student@123', name: 'Login User' });

    const bad = await request(app())
      .post('/api/auth/login')
      .send({ email: 'login@campus.edu', password: 'WrongPass1' });
    expect(bad.status).toBe(401);

    const token = await login('login@campus.edu', 'Student@123');
    const me = await request(app()).get('/api/auth/me').set(auth(token));
    expect(me.status).toBe(200);
    expect(me.body.data.name).toBe('Login User');

    await request(app()).get('/api/auth/me').expect(401);
  });

  it('supports password reset end to end', async () => {
    await createUser({ email: 'reset@campus.edu', password: 'Student@123' });

    const forgot = await request(app())
      .post('/api/auth/forgot-password')
      .send({ email: 'reset@campus.edu' });
    expect(forgot.status).toBe(200);
    const devToken = forgot.body.data.devResetToken as string;
    expect(devToken).toBeTruthy();

    const reset = await request(app())
      .post('/api/auth/reset-password')
      .send({ token: devToken, password: 'NewPass@123' });
    expect(reset.status).toBe(200);

    const token = await login('reset@campus.edu', 'NewPass@123');
    expect(token).toBeTruthy();
  });

  it('enforces role based access control on admin endpoints', async () => {
    await createUser({ email: 'student.rbac@campus.edu', password: 'Student@123' });
    await createUser({
      email: 'admin.rbac@campus.edu',
      password: 'Admin@123',
      role: 'admin',
      name: 'Admin User',
    });

    const studentToken = await login('student.rbac@campus.edu', 'Student@123');
    const adminToken = await login('admin.rbac@campus.edu', 'Admin@123');

    const denied = await request(app()).get('/api/admin/users').set(auth(studentToken));
    expect(denied.status).toBe(403);

    const allowed = await request(app()).get('/api/admin/users').set(auth(adminToken));
    expect(allowed.status).toBe(200);
    expect(Array.isArray(allowed.body.data)).toBe(true);
  });

  it('prevents deactivated accounts from signing in', async () => {
    const user = await createUser({ email: 'off@campus.edu', password: 'Student@123' });
    user.isActive = false;
    await user.save();

    const res = await request(app())
      .post('/api/auth/login')
      .send({ email: 'off@campus.edu', password: 'Student@123' });
    expect(res.status).toBe(403);
  });
});
