import type { Request, Response } from 'express';
import { EMERGENCY_TYPES, STATUS_META } from '@campus/shared';
import { EmergencyRequest } from '../models/emergency.model';
import { User } from '../models/user.model';
import { ApiError } from '../utils/ApiError';
import { created, ok, paginated, buildMeta } from '../utils/responses';
import { emergencyPublic } from '../utils/serializers';
import { escapeRegex, getListQuery, sortOption } from '../utils/query';
import { makeReference } from '../utils/reference';
import { emitToStaff, emitToUser } from '../services/realtime.service';
import { notifyStaff, notifyUser } from '../services/notification.service';
import { logAudit } from '../services/audit.service';

const populateRequest = (query: any) =>
  query
    .populate('student', 'name studentId phone')
    .populate('assignedTo', 'name phone role')
    .populate('timeline.by', 'name')
    .populate('messages.sender', 'name role');

const typeLabel = (type: string) =>
  EMERGENCY_TYPES.find((t) => t.value === type)?.label ?? 'Emergency';

async function findRequest(id: string) {
  const doc = await populateRequest(EmergencyRequest.findById(id));
  if (!doc) throw ApiError.notFound('Emergency request not found');
  return doc;
}

export async function createEmergency(req: Request, res: Response) {
  const { type, severity, description, location } = req.body;
  const doc = await EmergencyRequest.create({
    referenceId: makeReference('EMS'),
    student: req.user!.id,
    type,
    severity,
    description: description || undefined,
    location,
    status: 'submitted',
    timeline: [
      {
        status: 'submitted',
        at: new Date(),
        by: req.user!.id,
        note: 'Emergency request submitted',
      },
    ],
  });

  const data = emergencyPublic(await findRequest(String(doc._id)));
  emitToStaff('emergency:new', data);
  await notifyStaff({
    type: 'emergency',
    title: `New ${typeLabel(type)} request`,
    message: `${req.user!.name} raised a ${severity} severity emergency at ${location.label || 'campus'}.`,
    data: { emergencyId: String(doc._id), referenceId: doc.referenceId, type },
  });
  await logAudit({
    actorId: req.user!.id,
    action: 'EMERGENCY_CREATED',
    entityType: 'EmergencyRequest',
    entityId: String(doc._id),
    meta: { type, severity, referenceId: doc.referenceId },
    ip: req.ip,
  });

  return created(res, data, 'Emergency request submitted successfully');
}

export async function listMyEmergencies(req: Request, res: Response) {
  const items = await populateRequest(
    EmergencyRequest.find({ student: req.user!.id }).sort({ createdAt: -1 }).limit(50),
  ).lean();
  return ok(res, items.map(emergencyPublic));
}

export async function getEmergency(req: Request, res: Response) {
  const doc = await findRequest(req.params.id);
  const isOwner = String(doc.student?._id) === req.user!.id;
  if (!isOwner && req.user!.role === 'student') throw ApiError.forbidden();
  return ok(res, emergencyPublic(doc));
}

export async function cancelEmergency(req: Request, res: Response) {
  const doc = await findRequest(req.params.id);
  const isOwner = String(doc.student?._id) === req.user!.id;
  const isStaff = req.user!.role !== 'student';
  if (!isOwner && !isStaff) throw ApiError.forbidden();
  if (['resolved', 'cancelled'].includes(doc.status)) {
    throw ApiError.badRequest('This request can no longer be cancelled');
  }
  if (isOwner && !isStaff && !['submitted', 'received'].includes(doc.status)) {
    throw ApiError.badRequest('A responder has already been assigned. Contact campus security to cancel.');
  }

  doc.status = 'cancelled';
  doc.timeline.push({
    status: 'cancelled',
    note: isOwner ? 'Cancelled by student' : 'Cancelled by staff',
    at: new Date(),
    by: req.user!.id as any,
  });
  await doc.save();

  const data = emergencyPublic(await findRequest(String(doc._id)));
  emitToStaff('emergency:update', data);
  emitToUser(String(doc.student), 'emergency:update', data);
  await notifyStaff({
    type: 'emergency_cancelled',
    title: 'Emergency request cancelled',
    message: `${data.referenceId} was cancelled.`,
    data: { emergencyId: String(doc._id) },
  });
  await logAudit({
    actorId: req.user!.id,
    action: 'EMERGENCY_CANCELLED',
    entityType: 'EmergencyRequest',
    entityId: String(doc._id),
    ip: req.ip,
  });
  return ok(res, data, 'Emergency request cancelled');
}

export async function listEmergencies(req: Request, res: Response) {
  const { page, limit, search, sort, order } = getListQuery(res);
  const { status, type, assignedToMe } = req.query as Record<string, string | undefined>;

  const filter: Record<string, any> = {};
  if (status && status !== 'all') {
    filter.status = status.includes(',') ? { $in: status.split(',') } : status;
  }
  if (type && type !== 'all') filter.type = type;
  if (assignedToMe === 'true') filter.assignedTo = req.user!.id;
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ referenceId: rx }, { description: rx }, { 'location.label': rx }];
  }

  const [total, items] = await Promise.all([
    EmergencyRequest.countDocuments(filter),
    populateRequest(
      EmergencyRequest.find(filter)
        .sort(sortOption(sort, order, ['createdAt', 'status', 'severity']) as any)
        .skip((page - 1) * limit)
        .limit(limit),
    ).lean(),
  ]);

  return paginated(res, items.map(emergencyPublic), buildMeta(page, limit, total));
}

export async function updateEmergencyStatus(req: Request, res: Response) {
  const doc = await EmergencyRequest.findById(req.params.id);
  if (!doc) throw ApiError.notFound('Emergency request not found');
  const { status, note } = req.body;

  if (status === 'cancelled' && doc.status === 'resolved') {
    throw ApiError.badRequest('A resolved request cannot be cancelled');
  }
  if (status !== 'cancelled') {
    const flow = ['submitted', 'received', 'assigned', 'en_route', 'arrived', 'resolved'];
    const current = flow.indexOf(doc.status);
    const next = flow.indexOf(status);
    if (next < current) throw ApiError.badRequest('Status cannot move backwards');
  }

  doc.status = status;
  if (status === 'assigned' && !doc.assignedTo) doc.assignedTo = req.user!.id as any;
  if (status === 'resolved') doc.resolvedAt = new Date();
  doc.timeline.push({
    status,
    note: note || undefined,
    at: new Date(),
    by: req.user!.id as any,
  });
  await doc.save();

  const data = emergencyPublic(await findRequest(String(doc._id)));
  emitToStaff('emergency:update', data);
  emitToUser(String(doc.student), 'emergency:update', data);
  await notifyUser({
    userId: String(doc.student),
    type: 'emergency_status',
    title: `Emergency ${STATUS_META[status]?.label ?? status}`,
    message: `Your emergency request ${doc.referenceId} is now "${STATUS_META[status]?.label ?? status}".`,
    data: { emergencyId: String(doc._id), referenceId: doc.referenceId, status },
  });
  await logAudit({
    actorId: req.user!.id,
    action: 'EMERGENCY_STATUS_UPDATED',
    entityType: 'EmergencyRequest',
    entityId: String(doc._id),
    meta: { status, note },
    ip: req.ip,
  });
  return ok(res, data, `Status updated to ${STATUS_META[status]?.label ?? status}`);
}

export async function assignEmergency(req: Request, res: Response) {
  const doc = await EmergencyRequest.findById(req.params.id);
  if (!doc) throw ApiError.notFound('Emergency request not found');
  if (['resolved', 'cancelled'].includes(doc.status)) {
    throw ApiError.badRequest('This request is already closed');
  }

  const staffId = (req.body?.staffId as string | undefined) || req.user!.id;
  const staff = await User.findById(staffId);
  if (!staff || !['security', 'medical', 'admin'].includes(staff.role) || !staff.isActive) {
    throw ApiError.badRequest('Select an active staff member');
  }

  doc.assignedTo = staff._id as any;
  if (['submitted', 'received'].includes(doc.status)) doc.status = 'assigned';
  doc.timeline.push({
    status: 'assigned',
    note: `Assigned to ${staff.name}`,
    at: new Date(),
    by: req.user!.id as any,
  });
  await doc.save();

  const data = emergencyPublic(await findRequest(String(doc._id)));
  emitToStaff('emergency:update', data);
  emitToUser(String(doc.student), 'emergency:update', data);
  if (String(staff._id) !== req.user!.id) {
    emitToUser(String(staff._id), 'emergency:assigned', data);
    await notifyUser({
      userId: String(staff._id),
      type: 'emergency_assigned',
      title: 'Emergency assigned to you',
      message: `${doc.referenceId} (${typeLabel(doc.type)}) has been assigned to you.`,
      data: { emergencyId: String(doc._id), referenceId: doc.referenceId },
    });
  }
  await notifyUser({
    userId: String(doc.student),
    type: 'emergency_status',
    title: 'Responder assigned',
    message: `${staff.name} is responding to your emergency request ${doc.referenceId}.`,
    data: { emergencyId: String(doc._id), referenceId: doc.referenceId },
  });
  await logAudit({
    actorId: req.user!.id,
    action: 'EMERGENCY_ASSIGNED',
    entityType: 'EmergencyRequest',
    entityId: String(doc._id),
    meta: { staffId: String(staff._id), staffName: staff.name },
    ip: req.ip,
  });
  return ok(res, data, `Assigned to ${staff.name}`);
}

export async function addEmergencyMessage(req: Request, res: Response) {
  const doc = await EmergencyRequest.findById(req.params.id);
  if (!doc) throw ApiError.notFound('Emergency request not found');
  const isOwner = String(doc.student) === req.user!.id;
  if (!isOwner && req.user!.role === 'student') throw ApiError.forbidden();

  const message = String(req.body?.message ?? '').trim();
  if (!message || message.length > 1000) {
    throw ApiError.badRequest('Message must be between 1 and 1000 characters');
  }

  doc.messages.push({ sender: req.user!.id as any, message, at: new Date() } as any);
  await doc.save();

  const data = emergencyPublic(await findRequest(String(doc._id)));
  emitToStaff('emergency:update', data);
  emitToUser(String(doc.student), 'emergency:update', data);
  if (String(doc.assignedTo) && String(doc.assignedTo) !== req.user!.id) {
    emitToUser(String(doc.assignedTo), 'emergency:update', data);
  }
  return ok(res, data.messages ?? [], 'Message sent');
}
