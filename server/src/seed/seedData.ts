import bcrypt from 'bcryptjs';
import { DEMO_ACCOUNTS } from '@campus/shared';
import { User } from '../models/user.model';
import { TrustedContact } from '../models/contact.model';
import { CampusLocation } from '../models/location.model';
import { SafetyAlert } from '../models/alert.model';
import { LostFoundItem } from '../models/lostfound.model';
import { ClaimRequest } from '../models/claim.model';
import { EmergencyRequest } from '../models/emergency.model';
import { MedicalRequest } from '../models/medical.model';
import { IncidentReport } from '../models/incident.model';
import { SafetyTimer } from '../models/timer.model';
import { Notification } from '../models/notification.model';
import { AuditLog } from '../models/audit.model';

const now = Date.now();
const at = (days: number, hours = 0) => new Date(now - days * 86_400_000 - hours * 3_600_000);

async function stamp(model: any, id: any, date: Date) {
  await model.collection.updateOne({ _id: id }, { $set: { createdAt: date, updatedAt: date } });
}

export async function seedDemoData(options: { reset?: boolean; quiet?: boolean } = {}) {
  const { reset = false, quiet = false } = options;

  const existing = await User.countDocuments();
  if (existing > 0 && !reset) {
    if (!quiet) console.log('[seed] Database already contains data - skipping (use reset to re-seed).');
    return;
  }

  if (reset && existing > 0) {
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

  const [studentHash, securityHash, medicalHash, adminHash] = await Promise.all([
    bcrypt.hash('Student@123', 10),
    bcrypt.hash('Security@123', 10),
    bcrypt.hash('Medical@123', 10),
    bcrypt.hash('Admin@123', 10),
  ]);

  const [areena, bilal, fatima, zainab, ali, imran, usman, sana, ayesha, admin] = await User.create([
    {
      name: 'Areena Malik',
      email: 'student@campus.edu',
      passwordHash: studentHash,
      role: 'student',
      studentId: 'STU-2022-0142',
      department: 'Computer Science',
      phone: '+92 300 1234567',
      lastLoginAt: at(0, 2),
    },
    {
      name: 'Bilal Ahmed',
      email: 'bilal.ahmed@campus.edu',
      passwordHash: studentHash,
      role: 'student',
      studentId: 'STU-2021-0087',
      department: 'Electrical Engineering',
      phone: '+92 301 2345678',
    },
    {
      name: 'Fatima Noor',
      email: 'fatima.noor@campus.edu',
      passwordHash: studentHash,
      role: 'student',
      studentId: 'STU-2023-0210',
      department: 'Business Administration',
      phone: '+92 302 3456789',
    },
    {
      name: 'Zainab Khan',
      email: 'zainab.khan@campus.edu',
      passwordHash: studentHash,
      role: 'student',
      studentId: 'STU-2022-0163',
      department: 'Psychology',
      phone: '+92 303 4567890',
    },
    {
      name: 'Ali Raza',
      email: 'ali.raza@campus.edu',
      passwordHash: studentHash,
      role: 'student',
      studentId: 'STU-2020-0045',
      department: 'Mechanical Engineering',
      phone: '+92 304 5678901',
    },
    {
      name: 'Imran Qureshi',
      email: 'security@campus.edu',
      passwordHash: securityHash,
      role: 'security',
      department: 'Campus Security',
      phone: '+92 42 111 222 333',
      lastLoginAt: at(0, 1),
    },
    {
      name: 'Usman Tariq',
      email: 'usman.tariq@campus.edu',
      passwordHash: securityHash,
      role: 'security',
      department: 'Campus Security - Patrol',
      phone: '+92 42 111 222 334',
    },
    {
      name: 'Dr. Sana Raza',
      email: 'medical@campus.edu',
      passwordHash: medicalHash,
      role: 'medical',
      department: 'Campus Medical Center',
      phone: '+92 42 111 444 555',
      lastLoginAt: at(0, 3),
    },
    {
      name: 'Ayesha Siddiqui',
      email: 'ayesha.siddiqui@campus.edu',
      passwordHash: medicalHash,
      role: 'medical',
      department: 'Campus Medical Center - Nursing',
      phone: '+92 42 111 444 556',
    },
    {
      name: 'Hassan Ali',
      email: 'admin@campus.edu',
      passwordHash: adminHash,
      role: 'admin',
      department: 'Campus Operations',
      phone: '+92 42 111 000 111',
      lastLoginAt: at(0, 4),
    },
  ]);

  await CampusLocation.create([
    {
      name: 'Main Gate Security Office',
      category: 'security_office',
      description: '24/7 campus security control room and Lost & Found desk.',
      lat: 31.5211,
      lng: 74.3582,
      phone: '+92 42 111 222 333',
    },
    {
      name: 'Campus Medical Center',
      category: 'medical',
      description: 'Walk-in clinic, first aid and ambulance coordination.',
      lat: 31.5198,
      lng: 74.3591,
      phone: '+92 42 111 444 555',
    },
    {
      name: 'Library Safe Zone',
      category: 'safe_zone',
      description: 'Staffed safe zone with direct intercom to security.',
      lat: 31.5201,
      lng: 74.3574,
      phone: '+92 42 111 222 335',
    },
    {
      name: 'Engineering Block',
      category: 'building',
      description: 'Engineering labs, lecture halls and faculty offices.',
      lat: 31.5208,
      lng: 74.357,
    },
    {
      name: 'Science Block',
      category: 'building',
      description: 'Physics, chemistry and biology departments.',
      lat: 31.5194,
      lng: 74.3577,
    },
    {
      name: 'North Emergency Exit',
      category: 'emergency_exit',
      description: 'Assembly point for the north side of campus.',
      lat: 31.5216,
      lng: 74.359,
    },
    {
      name: 'Emergency Call Point - Library',
      category: 'emergency_point',
      description: 'Blue-lit call point with a direct line to security.',
      lat: 31.5202,
      lng: 74.3572,
    },
    {
      name: 'Sports Complex Safe Zone',
      category: 'safe_zone',
      description: 'Supervised safe zone during evening sports activities.',
      lat: 31.519,
      lng: 74.3585,
    },
  ]);

  const [maryam, kamran] = await TrustedContact.create([
    {
      owner: areena._id,
      name: 'Maryam Malik',
      relation: 'Sister',
      phone: '+92 300 7654321',
      email: 'maryam.malik@example.com',
      priority: 1,
      notifyOnSOS: true,
      notifyOnTimer: true,
    },
    {
      owner: areena._id,
      name: 'Kamran Malik',
      relation: 'Uncle',
      phone: '+92 321 9988776',
      email: 'kamran.malik@example.com',
      priority: 2,
      notifyOnSOS: true,
      notifyOnTimer: false,
    },
  ]);

  await SafetyAlert.create([
    {
      title: 'Building access update',
      description:
        'North entrance card readers are being upgraded today from 4:00 PM to 6:00 PM. Please use the main gate during this period and carry your student ID.',
      category: 'security',
      severity: 'info',
      location: 'Engineering Block',
      active: true,
      publishedAt: at(0, 3),
      createdBy: admin._id,
      readBy: [areena._id],
    },
    {
      title: 'Weather advisory',
      description:
        'Heavy rain and strong winds are expected between 6:00 PM and 10:00 PM. Avoid the underpass and report any fallen branches to security.',
      category: 'weather',
      severity: 'warning',
      location: 'All campus',
      active: true,
      publishedAt: at(0, 6),
      createdBy: admin._id,
    },
    {
      title: 'Campus safety notice',
      description:
        'Please keep your student ID visible on campus and report unattended bags to security. Theft reports have increased around the library this week.',
      category: 'general',
      severity: 'info',
      location: 'Library',
      active: true,
      publishedAt: at(1),
      createdBy: admin._id,
    },
    {
      title: 'Fire drill completed',
      description:
        'The scheduled fire drill for the Science Block has been completed. Thank you for following evacuation instructions.',
      category: 'emergency',
      severity: 'info',
      location: 'Science Block',
      active: false,
      publishedAt: at(4),
      createdBy: admin._id,
    },
  ]);

  const [wallet, bottle, notebook, phoneItem, keys] = await LostFoundItem.create([
    {
      referenceId: 'LF-014',
      type: 'found',
      name: 'Black wallet',
      category: 'accessories',
      description:
        'Black leather wallet with a student ID and a blue bank card inside. Found near the main gate.',
      color: 'Black',
      brand: 'Levi',
      location: 'Main Gate',
      currentLocation: 'Campus Security Office',
      occurredAt: at(1),
      status: 'claim_requested',
      contactPreference: 'Collect from the security office with your student ID',
      reportedBy: bilal._id,
    },
    {
      referenceId: 'LF-015',
      type: 'found',
      name: 'Blue water bottle',
      category: 'other',
      description: 'Blue stainless steel water bottle with a dent on the base. Found in the library.',
      color: 'Blue',
      brand: 'Milton',
      location: 'Library - Ground Floor',
      currentLocation: 'Library front desk',
      occurredAt: at(2),
      status: 'available',
      reportedBy: fatima._id,
    },
    {
      referenceId: 'LF-016',
      type: 'found',
      name: 'Student notebook',
      category: 'books',
      description: 'Spiral notebook with psychology notes and a green cover, found in Science Block.',
      color: 'Green',
      location: 'Science Block - Room 12',
      currentLocation: 'Science Block reception',
      occurredAt: at(3),
      status: 'available',
      reportedBy: zainab._id,
    },
    {
      referenceId: 'LF-017',
      type: 'lost',
      name: 'iPhone 13 (blue)',
      category: 'electronics',
      description: 'Blue iPhone 13 with a clear case and a cracked screen protector. Last seen after practice.',
      color: 'Blue',
      brand: 'Apple',
      location: 'Sports Complex',
      occurredAt: at(1),
      status: 'available',
      reportedBy: areena._id,
    },
    {
      referenceId: 'LF-018',
      type: 'lost',
      name: 'Set of keys',
      category: 'keys',
      description: 'Three keys on a maroon keychain with a small torch. Probably lost in the cafeteria.',
      location: 'Cafeteria',
      occurredAt: at(4),
      status: 'available',
      reportedBy: ali._id,
    },
  ]);

  await LostFoundItem.collection.updateOne({ _id: wallet._id }, { $set: { createdAt: at(1) } });
  await LostFoundItem.collection.updateOne({ _id: bottle._id }, { $set: { createdAt: at(2) } });
  await LostFoundItem.collection.updateOne({ _id: notebook._id }, { $set: { createdAt: at(3) } });
  await LostFoundItem.collection.updateOne({ _id: phoneItem._id }, { $set: { createdAt: at(1, 4) } });
  await LostFoundItem.collection.updateOne({ _id: keys._id }, { $set: { createdAt: at(4) } });

  const claim = await ClaimRequest.create({
    item: wallet._id,
    claimant: areena._id,
    message:
      'This is my wallet. It has my student ID (STU-2022-0142) inside and a blue bank card. I lost it near the main gate yesterday.',
    answer: 'STU-2022-0142',
    status: 'pending',
  });
  await stamp(ClaimRequest, claim._id, at(0, 5));

  const fire = await EmergencyRequest.create({
    referenceId: 'EMS-10428',
    student: fatima._id,
    type: 'fire',
    severity: 'high',
    description: 'Smoke coming from a lab on the second floor of Engineering Block. The alarm has not sounded yet.',
    location: { lat: 31.5208, lng: 74.357, label: 'Engineering Block - Room 204' },
    status: 'assigned',
    assignedTo: imran._id,
    timeline: [
      { status: 'submitted', at: at(0, 2), by: fatima._id, note: 'Emergency request submitted' },
      { status: 'received', at: new Date(at(0, 2).getTime() + 60_000), by: imran._id, note: 'Security control room received the request' },
      { status: 'assigned', at: new Date(at(0, 2).getTime() + 150_000), by: imran._id, note: 'Imran Qureshi assigned as responder' },
    ],
    messages: [
      {
        sender: imran._id,
        message: 'Security team is on the way. Please move to the nearest exit and avoid the elevators.',
        at: new Date(at(0, 2).getTime() + 180_000),
      },
      {
        sender: fatima._id,
        message: 'I am near the north stairwell on the second floor.',
        at: new Date(at(0, 2).getTime() + 240_000),
      },
    ],
  });
  await stamp(EmergencyRequest, fire._id, at(0, 2));

  const threat = await EmergencyRequest.create({
    referenceId: 'EMS-10429',
    student: bilal._id,
    type: 'security_threat',
    severity: 'critical',
    description: 'A person is shouting threats and carrying a metal rod near the parking lot.',
    location: { lat: 31.5191, lng: 74.3598, label: 'Parking Lot C' },
    status: 'en_route',
    assignedTo: usman._id,
    timeline: [
      { status: 'submitted', at: at(0, 1), by: bilal._id, note: 'Emergency request submitted' },
      { status: 'received', at: new Date(at(0, 1).getTime() + 40_000), by: usman._id, note: 'Received by security' },
      { status: 'assigned', at: new Date(at(0, 1).getTime() + 90_000), by: usman._id, note: 'Usman Tariq assigned' },
      { status: 'en_route', at: new Date(at(0, 1).getTime() + 120_000), by: usman._id, note: 'Responder en route' },
    ],
  });
  await stamp(EmergencyRequest, threat._id, at(0, 1));

  const resolved = await EmergencyRequest.create({
    referenceId: 'EMS-10426',
    student: areena._id,
    type: 'suspicious_activity',
    severity: 'medium',
    description: 'Someone was trying the library windows after closing time.',
    location: { lat: 31.5201, lng: 74.3574, label: 'Library - East Side' },
    status: 'resolved',
    assignedTo: imran._id,
    resolvedAt: at(1, 20),
    timeline: [
      { status: 'submitted', at: at(2), by: areena._id, note: 'Emergency request submitted' },
      { status: 'received', at: new Date(at(2).getTime() + 80_000), by: imran._id, note: 'Security received' },
      { status: 'assigned', at: new Date(at(2).getTime() + 180_000), by: imran._id, note: 'Assigned to patrol' },
      { status: 'en_route', at: new Date(at(2).getTime() + 240_000), by: imran._id, note: 'Patrol car dispatched' },
      { status: 'arrived', at: new Date(at(2).getTime() + 420_000), by: imran._id, note: 'Patrol arrived at the library' },
      { status: 'resolved', at: at(1, 20), by: imran._id, note: 'Area checked and secured' },
    ],
  });
  await stamp(EmergencyRequest, resolved._id, at(2));

  const accident = await EmergencyRequest.create({
    referenceId: 'EMS-10430',
    student: zainab._id,
    type: 'accident',
    severity: 'high',
    description: 'A student fell from the bleachers and has a suspected broken arm.',
    location: { lat: 31.519, lng: 74.3585, label: 'Sports Complex - Court 2' },
    status: 'arrived',
    assignedTo: imran._id,
    timeline: [
      { status: 'submitted', at: at(0, 0.5), by: zainab._id, note: 'Emergency request submitted' },
      { status: 'received', at: new Date(at(0, 0.5).getTime() + 50_000), by: imran._id, note: 'Security received' },
      { status: 'assigned', at: new Date(at(0, 0.5).getTime() + 90_000), by: imran._id, note: 'Assigned' },
      { status: 'en_route', at: new Date(at(0, 0.5).getTime() + 120_000), by: imran._id, note: 'Responder en route' },
      { status: 'arrived', at: new Date(at(0, 0.5).getTime() + 240_000), by: imran._id, note: 'Responder arrived' },
    ],
  });
  await stamp(EmergencyRequest, accident._id, at(0, 0.5));

  const harassment = await EmergencyRequest.create({
    referenceId: 'EMS-10425',
    student: areena._id,
    type: 'harassment',
    severity: 'high',
    description: 'A group keeps following me and making inappropriate comments near the cafeteria.',
    location: { lat: 31.5197, lng: 74.3588, label: 'Cafeteria - East Entrance' },
    status: 'resolved',
    assignedTo: imran._id,
    resolvedAt: at(4, 12),
    timeline: [
      { status: 'submitted', at: at(5), by: areena._id, note: 'Emergency request submitted' },
      { status: 'received', at: new Date(at(5).getTime() + 70_000), by: imran._id, note: 'Security received' },
      { status: 'assigned', at: new Date(at(5).getTime() + 160_000), by: imran._id, note: 'Assigned' },
      { status: 'resolved', at: at(4, 12), by: imran._id, note: 'Individuals identified and warned; case handed to student affairs' },
    ],
  });
  await stamp(EmergencyRequest, harassment._id, at(5));

  const medicalEmergency = await EmergencyRequest.create({
    referenceId: 'EMS-10431',
    student: ali._id,
    type: 'medical',
    severity: 'high',
    description: 'Student fainted in the cafeteria and is not fully responsive.',
    location: { lat: 31.5197, lng: 74.3588, label: 'Cafeteria - Main Hall' },
    status: 'submitted',
    timeline: [{ status: 'submitted', at: at(0, 0.15), by: ali._id, note: 'Emergency request submitted' }],
  });
  await stamp(EmergencyRequest, medicalEmergency._id, at(0, 0.15));

  const med1 = await MedicalRequest.create({
    referenceId: 'MED-10021',
    student: zainab._id,
    kind: 'ambulance',
    description: 'Suspected broken wrist after a fall. Needs transport to the hospital.',
    notes: 'No known allergies. Student is conscious and stable.',
    destination: 'City General Hospital',
    location: { lat: 31.519, lng: 74.3585, label: 'Sports Complex' },
    status: 'en_route',
    assignedTo: sana._id,
    timeline: [
      { status: 'submitted', at: at(0, 1.2), by: zainab._id, note: 'Ambulance requested' },
      { status: 'received', at: new Date(at(0, 1.2).getTime() + 60_000), by: sana._id, note: 'Medical center received request' },
      { status: 'assigned', at: new Date(at(0, 1.2).getTime() + 120_000), by: sana._id, note: 'Dr. Sana Raza assigned' },
      { status: 'en_route', at: new Date(at(0, 1.2).getTime() + 240_000), by: sana._id, note: 'Ambulance en route from City General' },
    ],
  });
  await stamp(MedicalRequest, med1._id, at(0, 1.2));

  const med2 = await MedicalRequest.create({
    referenceId: 'MED-10022',
    student: areena._id,
    kind: 'assistance',
    description: 'Severe migraine and dizziness during a lecture.',
    location: { lat: 31.5194, lng: 74.3577, label: 'Science Block - Lecture Hall 3' },
    status: 'resolved',
    assignedTo: ayesha._id,
    resolvedAt: at(2, 14),
    timeline: [
      { status: 'submitted', at: at(3), by: areena._id, note: 'Medical assistance requested' },
      { status: 'received', at: new Date(at(3).getTime() + 60_000), by: ayesha._id, note: 'Received' },
      { status: 'assigned', at: new Date(at(3).getTime() + 120_000), by: ayesha._id, note: 'Nurse assigned' },
      { status: 'arrived', at: new Date(at(3).getTime() + 600_000), by: ayesha._id, note: 'Nurse arrived' },
      { status: 'resolved', at: at(2, 14), by: ayesha._id, note: 'Student assessed and advised to rest' },
    ],
  });
  await stamp(MedicalRequest, med2._id, at(3));

  const med3 = await MedicalRequest.create({
    referenceId: 'MED-10023',
    student: bilal._id,
    kind: 'sos',
    description: 'Difficulty breathing after a lab experiment.',
    notes: 'Possible chemical exposure. Inhaler not available.',
    location: { lat: 31.5208, lng: 74.357, label: 'Engineering Block - Chemistry Lab' },
    status: 'arrived',
    assignedTo: ayesha._id,
    timeline: [
      { status: 'submitted', at: at(0, 0.8), by: bilal._id, note: 'Medical SOS submitted' },
      { status: 'received', at: new Date(at(0, 0.8).getTime() + 40_000), by: ayesha._id, note: 'Received' },
      { status: 'assigned', at: new Date(at(0, 0.8).getTime() + 80_000), by: ayesha._id, note: 'Assigned' },
      { status: 'en_route', at: new Date(at(0, 0.8).getTime() + 120_000), by: ayesha._id, note: 'En route' },
      { status: 'arrived', at: new Date(at(0, 0.8).getTime() + 300_000), by: ayesha._id, note: 'Medical staff arrived' },
    ],
  });
  await stamp(MedicalRequest, med3._id, at(0, 0.8));

  const med4 = await MedicalRequest.create({
    referenceId: 'MED-10024',
    student: fatima._id,
    kind: 'assistance',
    description: 'Feeling faint and need a check-up.',
    location: { lat: 31.5201, lng: 74.3574, label: 'Library - Ground Floor' },
    status: 'submitted',
    timeline: [{ status: 'submitted', at: at(0, 0.1), by: fatima._id, note: 'Medical assistance requested' }],
  });
  await stamp(MedicalRequest, med4._id, at(0, 0.1));

  const inc1 = await IncidentReport.create({
    referenceId: 'INC-00024',
    reportedBy: fatima._id,
    anonymous: false,
    category: 'unsafe_area',
    description:
      'The lights in the Engineering Block stairwell have been out for three days. It is completely dark after 6 PM and feels unsafe.',
    happenedAt: at(1),
    location: 'Engineering Block - North Stairwell',
    status: 'investigating',
    assignedTo: imran._id,
    updates: [
      { message: 'Report received. Security is reviewing the area.', at: at(1, -2), by: imran._id },
      { message: 'CCTV footage under review and facilities team notified.', at: at(0, 6), by: imran._id },
    ],
  });
  await stamp(IncidentReport, inc1._id, at(1));

  const inc2 = await IncidentReport.create({
    referenceId: 'INC-00025',
    reportedBy: bilal._id,
    anonymous: true,
    category: 'harassment',
    description: 'A group of students are repeatedly harassing first-year students near the bus stop.',
    happenedAt: at(2),
    location: 'Bus Stop - West Gate',
    status: 'under_review',
    updates: [{ message: 'Anonymous report received. Under review by student affairs.', at: at(2, -1) }],
  });
  await stamp(IncidentReport, inc2._id, at(2));

  const inc3 = await IncidentReport.create({
    referenceId: 'INC-00023',
    reportedBy: areena._id,
    anonymous: false,
    category: 'theft',
    description: 'My laptop bag was taken from the library reading room while I was getting water.',
    happenedAt: at(5),
    location: 'Library - Reading Room',
    status: 'resolved',
    assignedTo: imran._id,
    updates: [
      { message: 'Report received and CCTV requested.', at: at(5, -1), by: imran._id },
      { message: 'Bag recovered from the lost property office. Owner notified.', at: at(4), by: imran._id },
      { message: 'Case closed. Bag returned to the student.', at: at(3), by: imran._id },
    ],
  });
  await stamp(IncidentReport, inc3._id, at(5));

  const inc4 = await IncidentReport.create({
    referenceId: 'INC-00026',
    reportedBy: zainab._id,
    anonymous: false,
    category: 'suspicious_activity',
    description: 'An unknown person was taking photos of the girls hostel entrance.',
    happenedAt: at(0, 2),
    location: 'Girls Hostel - Main Entrance',
    status: 'submitted',
    updates: [{ message: 'Report submitted', at: at(0, 2) }],
  });
  await stamp(IncidentReport, inc4._id, at(0, 2));

  const timer1 = await SafetyTimer.create({
    user: areena._id,
    durationMinutes: 45,
    startedAt: at(3, 1),
    expiresAt: new Date(at(3, 1).getTime() + 45 * 60_000),
    status: 'completed',
    shareLocation: true,
    destination: 'Library to North Gate',
    trustedContact: maryam._id,
    expiredHandled: true,
  });
  await stamp(SafetyTimer, timer1._id, at(3, 1));

  const timer2 = await SafetyTimer.create({
    user: bilal._id,
    durationMinutes: 30,
    startedAt: at(2, 2),
    expiresAt: new Date(at(2, 2).getTime() + 30 * 60_000),
    status: 'completed',
    shareLocation: true,
    destination: 'Sports Complex to Hostel',
    expiredHandled: true,
  });
  await stamp(SafetyTimer, timer2._id, at(2, 2));

  const notifications = await Notification.create([
    {
      user: areena._id,
      type: 'welcome',
      title: 'Welcome to Campus Safety',
      message: 'Your safety toolkit is ready. Add a trusted contact and complete your profile.',
      read: true,
    },
    {
      user: areena._id,
      type: 'alert',
      title: 'Weather advisory',
      message: 'Heavy rain and strong winds are expected between 6:00 PM and 10:00 PM.',
      read: false,
      data: { alertCategory: 'weather' },
    },
    {
      user: areena._id,
      type: 'claim',
      title: 'Claim submitted',
      message: 'Your claim for the black wallet is pending verification by campus staff.',
      read: false,
    },
    {
      user: imran._id,
      type: 'emergency',
      title: 'New Fire request',
      message: 'Fatima Noor raised a high severity emergency at Engineering Block.',
      read: false,
    },
    {
      user: sana._id,
      type: 'medical',
      title: 'New Ambulance request',
      message: 'Zainab Khan requested an ambulance at the Sports Complex.',
      read: false,
    },
    {
      user: admin._id,
      type: 'claim',
      title: 'New Lost & Found claim',
      message: 'Areena Malik submitted a claim for "Black wallet" (LF-014).',
      read: false,
    },
  ]);
  await stamp(Notification, notifications[0]._id, at(6));
  await stamp(Notification, notifications[1]._id, at(0, 6));
  await stamp(Notification, notifications[2]._id, at(0, 5));
  await stamp(Notification, notifications[3]._id, at(0, 2));
  await stamp(Notification, notifications[4]._id, at(0, 1.2));
  await stamp(Notification, notifications[5]._id, at(0, 5));

  const auditEntries = await AuditLog.create([
    {
      actor: admin._id,
      action: 'ALERT_CREATED',
      entityType: 'SafetyAlert',
      entityId: 'weather-advisory',
      meta: { severity: 'warning' },
      ip: '127.0.0.1',
    },
    {
      actor: imran._id,
      action: 'EMERGENCY_STATUS_UPDATED',
      entityType: 'EmergencyRequest',
      entityId: String(fire._id),
      meta: { status: 'assigned' },
      ip: '127.0.0.1',
    },
    {
      actor: admin._id,
      action: 'USER_UPDATED',
      entityType: 'User',
      entityId: String(usman._id),
      meta: { role: 'security' },
      ip: '127.0.0.1',
    },
    {
      actor: areena._id,
      action: 'CLAIM_CREATED',
      entityType: 'ClaimRequest',
      entityId: String(claim._id),
      meta: { item: 'Black wallet' },
      ip: '127.0.0.1',
    },
  ]);
  await stamp(AuditLog, auditEntries[0]._id, at(0, 6));
  await stamp(AuditLog, auditEntries[1]._id, at(0, 1.9));
  await stamp(AuditLog, auditEntries[2]._id, at(2));
  await stamp(AuditLog, auditEntries[3]._id, at(0, 5));

  void kamran;

  if (!quiet) {
    console.log('[seed] Demo data created successfully.');
    console.table(DEMO_ACCOUNTS);
  }
}
