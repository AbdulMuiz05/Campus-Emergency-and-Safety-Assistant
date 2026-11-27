import type { Request, Response } from 'express';
import { EMERGENCY_TYPES, MEDICAL_KINDS } from '@campus/shared';
import { EmergencyRequest } from '../models/emergency.model';
import { MedicalRequest } from '../models/medical.model';
import { IncidentReport } from '../models/incident.model';
import { ClaimRequest } from '../models/claim.model';
import { SafetyAlert } from '../models/alert.model';
import { LostFoundItem } from '../models/lostfound.model';
import { SafetyTimer } from '../models/timer.model';
import { TrustedContact } from '../models/contact.model';
import { Notification } from '../models/notification.model';
import { User } from '../models/user.model';
import { ok } from '../utils/responses';
import {
  alertPublic,
  claimPublic,
  emergencyPublic,
  incidentPublic,
  medicalPublic,
  timerPublic,
} from '../utils/serializers';

const ACTIVE = ['submitted', 'received', 'assigned', 'en_route', 'arrived'];

const requestPopulate = (query: any) =>
  query
    .populate('student', 'name studentId phone')
    .populate('assignedTo', 'name phone role')
    .populate('timeline.by', 'name')
    .populate('messages.sender', 'name role');

export async function studentDashboard(req: Request, res: Response) {
  const userId = req.user!.id;
  const [emergencies, medical, activeEmergency, activeMedical, timer, unread, alerts, contactCount] =
    await Promise.all([
      requestPopulate(EmergencyRequest.find({ student: userId }).sort({ createdAt: -1 }).limit(3)).lean(),
      requestPopulate(MedicalRequest.find({ student: userId }).sort({ createdAt: -1 }).limit(3)).lean(),
      requestPopulate(EmergencyRequest.findOne({ student: userId, status: { $in: ACTIVE } }).sort({ createdAt: -1 })).lean(),
      requestPopulate(MedicalRequest.findOne({ student: userId, status: { $in: ACTIVE } }).sort({ createdAt: -1 })).lean(),
      SafetyTimer.findOne({ user: userId, status: 'active' }).sort({ createdAt: -1 }).populate('trustedContact', 'name phone').lean(),
      Notification.countDocuments({ user: userId, read: false }),
      SafetyAlert.find({ active: true }).sort({ publishedAt: -1 }).limit(3).lean(),
      TrustedContact.countDocuments({ owner: userId }),
    ]);

  const recentRequests = [
    ...emergencies.map((doc: any) => ({
      kind: 'emergency' as const,
      id: String(doc._id),
      referenceId: doc.referenceId,
      title: EMERGENCY_TYPES.find((t) => t.value === doc.type)?.label ?? 'Emergency',
      status: doc.status,
      severity: doc.severity,
      createdAt: doc.createdAt,
    })),
    ...medical.map((doc: any) => ({
      kind: 'medical' as const,
      id: String(doc._id),
      referenceId: doc.referenceId,
      title: MEDICAL_KINDS.find((k) => k.value === doc.kind)?.label ?? 'Medical',
      status: doc.status,
      severity: null,
      createdAt: doc.createdAt,
    })),
  ]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);

  return ok(res, {
    recentRequests,
    activeEmergency: activeEmergency ? emergencyPublic(activeEmergency) : null,
    activeMedical: activeMedical ? medicalPublic(activeMedical) : null,
    activeTimer: timer ? timerPublic(timer) : null,
    unreadNotifications: unread,
    alerts: alerts.map((doc: any) => alertPublic(doc, userId)),
    trustedContacts: contactCount,
  });
}

export async function staffDashboard(req: Request, res: Response) {
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setUTCHours(0, 0, 0, 0);
  sevenDaysAgo.setUTCDate(sevenDaysAgo.getUTCDate() - 6);

  const [
    emergencyRequests,
    activeEmergencies,
    resolvedEmergencies,
    medicalRequests,
    openIncidents,
    pendingClaims,
    activeAlerts,
    lostFoundReports,
    totalStudents,
    totalStaff,
    recentEmergencies,
    recentMedical,
    recentIncidents,
    recentClaims,
    emergencyDocs,
    incidentDocs,
    typeAggregation,
  ] = await Promise.all([
    EmergencyRequest.countDocuments(),
    EmergencyRequest.countDocuments({ status: { $in: ACTIVE } }),
    EmergencyRequest.countDocuments({ status: 'resolved' }),
    MedicalRequest.countDocuments({ status: { $in: ACTIVE } }),
    IncidentReport.countDocuments({ status: { $nin: ['resolved', 'closed'] } }),
    ClaimRequest.countDocuments({ status: 'pending' }),
    SafetyAlert.countDocuments({ active: true }),
    LostFoundItem.countDocuments(),
    User.countDocuments({ role: 'student', isActive: true }),
    User.countDocuments({ role: { $in: ['security', 'medical', 'admin'] }, isActive: true }),
    requestPopulate(EmergencyRequest.find().sort({ createdAt: -1 }).limit(6)).lean(),
    requestPopulate(MedicalRequest.find().sort({ createdAt: -1 }).limit(5)).lean(),
    IncidentReport.find().sort({ createdAt: -1 }).limit(5).populate('reportedBy', 'name').populate('assignedTo', 'name').lean(),
    ClaimRequest.find().sort({ createdAt: -1 }).limit(5).populate('item', 'name').populate('claimant', 'name email').lean(),
    EmergencyRequest.find({ createdAt: { $gte: sevenDaysAgo } }).select('createdAt').lean(),
    IncidentReport.find({ createdAt: { $gte: sevenDaysAgo } }).select('createdAt').lean(),
    EmergencyRequest.aggregate([
      { $match: { createdAt: { $gte: sevenDaysAgo } } },
      { $group: { _id: '$type', count: { $sum: 1 } } },
    ]),
  ]);

  const chart: { date: string; emergencies: number; incidents: number }[] = [];
  for (let i = 0; i < 7; i++) {
    const d = new Date(sevenDaysAgo);
    d.setUTCDate(d.getUTCDate() + i);
    const key = d.toISOString().slice(0, 10);
    chart.push({
      date: key,
      emergencies: emergencyDocs.filter((e: any) => new Date(e.createdAt).toISOString().slice(0, 10) === key).length,
      incidents: incidentDocs.filter((e: any) => new Date(e.createdAt).toISOString().slice(0, 10) === key).length,
    });
  }

  return ok(res, {
    stats: {
      emergencyRequests,
      activeEmergencies,
      resolvedEmergencies,
      medicalRequests,
      openIncidents,
      pendingClaims,
      activeAlerts,
      lostFoundReports,
      totalStudents,
      totalStaff,
      chart,
      emergencyByType: (typeAggregation as any[]).map((row) => ({ type: row._id, count: row.count })),
    },
    recentEmergencies: recentEmergencies.map(emergencyPublic),
    recentMedical: recentMedical.map(medicalPublic),
    recentIncidents: recentIncidents.map((doc: any) =>
      incidentPublic(doc, { viewerId: req.user!.id, isStaff: true }),
    ),
    recentClaims: recentClaims.map(claimPublic),
  });
}
