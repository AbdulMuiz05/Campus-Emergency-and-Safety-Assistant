import request from 'supertest';
import bcrypt from 'bcryptjs';
import { createApp } from '../src/app';
import { User } from '../src/models/user.model';
import { TrustedContact } from '../src/models/contact.model';
import { CampusLocation } from '../src/models/location.model';
import { SafetyAlert } from '../src/models/alert.model';
import { LostFoundItem } from '../src/models/lostfound.model';
import { ClaimRequest } from '../src/models/claim.model';
import { EmergencyRequest } from '../src/models/emergency.model';
import { MedicalRequest } from '../src/models/medical.model';
import { IncidentReport } from '../src/models/incident.model';
import { SafetyTimer } from '../src/models/timer.model';
import { Notification } from '../src/models/notification.model';
import { AuditLog } from '../src/models/audit.model';

export const app = () => createApp();

export async function resetDb() {
  await Promise.all([
    ClaimRequest.deleteMany({}),
    LostFoundItem.deleteMany({}),
    IncidentReport.deleteMany({}),
    EmergencyRequest.deleteMany({}),
    MedicalRequest.deleteMany({}),
    SafetyTimer.deleteMany({}),
    SafetyAlert.deleteMany({}),
    Notification.deleteMany({}),
    TrustedContact.deleteMany({}),
    CampusLocation.deleteMany({}),
    AuditLog.deleteMany({}),
    User.deleteMany({}),
  ]);
}

export async function createUser(input: {
  name?: string;
  email: string;
  password: string;
  role?: 'student' | 'security' | 'medical' | 'admin';
}) {
  return User.create({
    name: input.name ?? 'Test User',
    email: input.email,
    passwordHash: await bcrypt.hash(input.password, 4),
    role: input.role ?? 'student',
  });
}

export async function login(email: string, password: string): Promise<string> {
  const res = await request(app()).post('/api/auth/login').send({ email, password });
  if (res.status !== 200) {
    throw new Error(`Login failed (${res.status}): ${JSON.stringify(res.body)}`);
  }
  return res.body.data.token as string;
}

export const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

export const sampleLocation = { lat: 31.5204, lng: 74.3587, label: 'Main Campus' };
