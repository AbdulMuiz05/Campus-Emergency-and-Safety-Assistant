import type { Request, Response } from 'express';
import { MEDICAL_KINDS, STATUS_META } from '@campus/shared';
import { MedicalRequest } from '../models/medical.model';
import { User } from '../models/user.model';
import { ApiError } from '../utils/ApiError';
import { buildMeta, created, ok, paginated } from '../utils/responses';
import { medicalPublic } from '../utils/serializers';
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

const kindLabel = (kind: string) => MEDICAL_KINDS.find((k) => k.value === kind)?.label ?? 'Medical';

async function findRequest(id: string) {
  const doc = await populateRequest(MedicalRequest.findById(id));
  if (!doc) throw ApiError.notFound('Medical request not found');
  return doc;
}

export async function createMedicalRequest(req: Request, res: Response) {
  const { kind, description, notes, destination, location } = req.body;
  const doc = await MedicalRequest.create({
    referenceId: makeReference('MED'),
    student: req.user!.id,
    kind,
    description: description || undefined,
    notes: notes || undefined,
    destination: destination || undefined,
    location,
    status: 'submitted',
    timeline: [
      { status: 'submitted', at: new Date(), by: req.user!.id, note: `${kindLabel(kind)} request submitted` },
    ],
  });

  const data = medicalPublic(await findRequest(String(doc._id)));
  emitToStaff('medical:new', data);
  await notifyStaff({
    roles: kind === 'assistance' ? ['medical', 'admin'] : ['security', 'medical', 'admin'],
    type: 'medical',
    title: `New ${kindLabel(kind)}`,
    message: `${req.user!.name} requested ${kindLabel(kind).toLowerCase()} at ${location.label || 'campus'}.`,
    data: { medicalId: String(doc._id), referenceId: doc.referenceId, kind },
  });
  await logAudit({
    actorId: req.user!.id,
    action: 'MEDICAL_CREATED',
    entityType: 'MedicalRequest',
    entityId: String(doc._id),
    meta: { kind, referenceId: doc.referenceId },
    ip: req.ip,
  });
  return created(res, data, 'Medical request submitted successfully');
}

export async function listMyMedicalRequests(req: Request, res: Response) {
  const items = await populateRequest(
    MedicalRequest.find({ student: req.user!.id }).sort({ createdAt: -1 }).limit(50),
  ).lean();
  return ok(res, items.map(medicalPublic));
}

export async function getMedicalRequest(req: Request, res: Response) {
  const doc = await findRequest(req.params.id);
  const isOwner = String(doc.student?._id) === req.user!.id;
  if (!isOwner && req.user!.role === 'student') throw ApiError.forbidden();
  return ok(res, medicalPublic(doc));
}

export async function cancelMedicalRequest(req: Request, res: Response) {
  const doc = await findRequest(req.params.id);
  const isOwner = String(doc.student?._id) === req.user!.id;
  const isStaff = req.user!.role !== 'student';
  if (!isOwner && !isStaff) throw ApiError.forbidden();
  if (['resolved', 'cancelled'].includes(doc.status)) {
    throw ApiError.badRequest('This request can no longer be cancelled');
  }
  if (isOwner && !isStaff && !['submitted', 'received'].includes(doc.status)) {
    throw ApiError.badRequest('A responder has already been assigned. Contact the medical center to cancel.');
  }

  doc.status = 'cancelled';
  doc.timeline.push({
    status: 'cancelled',
    note: isOwner ? 'Cancelled by student' : 'Cancelled by staff',
    at: new Date(),
    by: req.user!.id as any,
  });
  await doc.save();

  const data = medicalPublic(await findRequest(String(doc._id)));
  emitToStaff('medical:update', data);
  emitToUser(String(doc.student), 'medical:update', data);
  await logAudit({
    actorId: req.user!.id,
    action: 'MEDICAL_CANCELLED',
    entityType: 'MedicalRequest',
    entityId: String(doc._id),
    ip: req.ip,
  });
  return ok(res, data, 'Medical request cancelled');
}

export async function listMedicalRequests(req: Request, res: Response) {
  const { page, limit, search, sort, order } = getListQuery(res);
  const { status, kind, assignedToMe } = req.query as Record<string, string | undefined>;

  const filter: Record<string, any> = {};
  if (status && status !== 'all') {
    filter.status = status.includes(',') ? { $in: status.split(',') } : status;
  }
  if (kind && kind !== 'all') filter.kind = kind;
  if (assignedToMe === 'true') filter.assignedTo = req.user!.id;
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ referenceId: rx }, { description: rx }, { 'location.label': rx }];
  }

  const [total, items] = await Promise.all([
    MedicalRequest.countDocuments(filter),
    populateRequest(
      MedicalRequest.find(filter)
        .sort(sortOption(sort, order, ['createdAt', 'status']) as any)
        .skip((page - 1) * limit)
        .limit(limit),
    ).lean(),
  ]);

  return paginated(res, items.map(medicalPublic), buildMeta(page, limit, total));
}

export async function updateMedicalStatus(req: Request, res: Response) {
  const doc = await MedicalRequest.findById(req.params.id);
  if (!doc) throw ApiError.notFound('Medical request not found');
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
  doc.timeline.push({ status, note: note || undefined, at: new Date(), by: req.user!.id as any });
  await doc.save();

  const data = medicalPublic(await findRequest(String(doc._id)));
  emitToStaff('medical:update', data);
  emitToUser(String(doc.student), 'medical:update', data);
  await notifyUser({
    userId: String(doc.student),
    type: 'medical_status',
    title: `Medical request ${STATUS_META[status]?.label ?? status}`,
    message: `Your medical request ${doc.referenceId} is now "${STATUS_META[status]?.label ?? status}".`,
    data: { medicalId: String(doc._id), referenceId: doc.referenceId, status },
  });
  await logAudit({
    actorId: req.user!.id,
    action: 'MEDICAL_STATUS_UPDATED',
    entityType: 'MedicalRequest',
    entityId: String(doc._id),
    meta: { status, note },
    ip: req.ip,
  });
  return ok(res, data, `Status updated to ${STATUS_META[status]?.label ?? status}`);
}

export async function assignMedicalRequest(req: Request, res: Response) {
  const doc = await MedicalRequest.findById(req.params.id);
  if (!doc) throw ApiError.notFound('Medical request not found');
  if (['resolved', 'cancelled'].includes(doc.status)) {
    throw ApiError.badRequest('This request is already closed');
  }

  const staffId = (req.body?.staffId as string | undefined) || req.user!.id;
  const staff = await User.findById(staffId);
  if (!staff || !['medical', 'security', 'admin'].includes(staff.role) || !staff.isActive) {
    throw ApiError.badRequest('Select an active medical staff member');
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

  const data = medicalPublic(await findRequest(String(doc._id)));
  emitToStaff('medical:update', data);
  emitToUser(String(doc.student), 'medical:update', data);
  if (String(staff._id) !== req.user!.id) {
    emitToUser(String(staff._id), 'medical:assigned', data);
    await notifyUser({
      userId: String(staff._id),
      type: 'medical_assigned',
      title: 'Medical request assigned to you',
      message: `${doc.referenceId} (${kindLabel(doc.kind)}) has been assigned to you.`,
      data: { medicalId: String(doc._id), referenceId: doc.referenceId },
    });
  }
  await notifyUser({
    userId: String(doc.student),
    type: 'medical_status',
    title: 'Medical responder assigned',
    message: `${staff.name} is handling your medical request ${doc.referenceId}.`,
    data: { medicalId: String(doc._id), referenceId: doc.referenceId },
  });
  await logAudit({
    actorId: req.user!.id,
    action: 'MEDICAL_ASSIGNED',
    entityType: 'MedicalRequest',
    entityId: String(doc._id),
    meta: { staffId: String(staff._id) },
    ip: req.ip,
  });
  return ok(res, data, `Assigned to ${staff.name}`);
}

export async function addMedicalMessage(req: Request, res: Response) {
  const doc = await MedicalRequest.findById(req.params.id);
  if (!doc) throw ApiError.notFound('Medical request not found');
  const isOwner = String(doc.student) === req.user!.id;
  if (!isOwner && req.user!.role === 'student') throw ApiError.forbidden();

  const message = String(req.body?.message ?? '').trim();
  if (!message || message.length > 1000) {
    throw ApiError.badRequest('Message must be between 1 and 1000 characters');
  }

  doc.messages.push({ sender: req.user!.id as any, message, at: new Date() } as any);
  await doc.save();

  const data = medicalPublic(await findRequest(String(doc._id)));
  emitToStaff('medical:update', data);
  emitToUser(String(doc.student), 'medical:update', data);
  return ok(res, data.messages ?? [], 'Message sent');
}
