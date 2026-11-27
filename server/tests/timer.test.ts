import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { app, auth, createUser, login, resetDb } from './helpers';
import { SafetyTimer } from '../src/models/timer.model';
import { Notification } from '../src/models/notification.model';
import { handleExpiredTimers } from '../src/services/timerScheduler.service';

describe('Safety timer', () => {
  beforeEach(async () => {
    await resetDb();
  });

  async function studentToken() {
    const user = await createUser({
      name: 'Timer Student',
      email: 'timer@campus.edu',
      password: 'Student@123',
    });
    return { token: await login('timer@campus.edu', 'Student@123'), userId: String(user._id) };
  }

  it('starts a timer, prevents duplicates, and completes it', async () => {
    const { token } = await studentToken();

    const created = await request(app())
      .post('/api/safety-timer')
      .set(auth(token))
      .send({ durationMinutes: 15, destination: 'Library to Hostel' });
    expect(created.status).toBe(201);
    expect(created.body.data.status).toBe('active');

    const duplicate = await request(app())
      .post('/api/safety-timer')
      .set(auth(token))
      .send({ durationMinutes: 10 });
    expect(duplicate.status).toBe(409);

    const checkIn = await request(app())
      .post(`/api/safety-timer/${created.body.data.id}/check-in`)
      .set(auth(token))
      .send({ status: 'completed' });
    expect(checkIn.status).toBe(200);
    expect(checkIn.body.data.status).toBe('completed');

    const active = await request(app()).get('/api/safety-timer/active').set(auth(token));
    expect(active.body.data).toBeNull();
  });

  it('extends an active timer', async () => {
    const { token } = await studentToken();
    const created = await request(app())
      .post('/api/safety-timer')
      .set(auth(token))
      .send({ durationMinutes: 10 });
    const originalExpiry = new Date(created.body.data.expiresAt).getTime();

    const extended = await request(app())
      .post(`/api/safety-timer/${created.body.data.id}/extend`)
      .set(auth(token))
      .send({ minutes: 15 });
    expect(extended.status).toBe(200);
    expect(new Date(extended.body.data.expiresAt).getTime()).toBeGreaterThan(originalExpiry);
  });

  it('expires timers and creates a safety event notification', async () => {
    const { token, userId } = await studentToken();
    const created = await request(app())
      .post('/api/safety-timer')
      .set(auth(token))
      .send({ durationMinutes: 30, destination: 'North Gate' });
    const timerId = created.body.data.id;

    await SafetyTimer.updateOne(
      { _id: timerId },
      { $set: { expiresAt: new Date(Date.now() - 60_000) } },
    );
    await handleExpiredTimers();

    const timer = await SafetyTimer.findById(timerId);
    expect(timer?.status).toBe('expired');

    const notification = await Notification.findOne({
      user: userId,
      type: 'safety_timer_expired',
    });
    expect(notification).toBeTruthy();
  });

  it('rejects invalid durations', async () => {
    const { token } = await studentToken();
    const res = await request(app())
      .post('/api/safety-timer')
      .set(auth(token))
      .send({ durationMinutes: 0 });
    expect(res.status).toBe(400);
  });
});
