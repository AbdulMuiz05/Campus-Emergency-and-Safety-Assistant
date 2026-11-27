import type { Request, Response } from 'express';
import { SafetyAlert } from '../models/alert.model';
import { ApiError } from '../utils/ApiError';
import { created, ok } from '../utils/responses';
import { alertPublic } from '../utils/serializers';
import { emitToAll, emitToStaff } from '../services/realtime.service';
import { notifyAllStudents } from '../services/notification.service';
import { logAudit } from '../services/audit.service';

export async function listAlerts(req: Request, res: Response) {
  const { category, active } = req.query as Record<string, string | undefined>;
  const filter: Record<string, any> = {};

  const isAdmin = req.user!.role === 'admin';
  if (active === 'all' && isAdmin) {
    // no status filter
  } else if (active === 'false' || active === 'inactive') {
    filter.active = false;
  } else {
    filter.active = true;
  }
  if (category && category !== 'all') filter.category = category;

  const items = await SafetyAlert.find(filter).sort({ publishedAt: -1 }).limit(100).lean();
  return ok(res, items.map((doc) => alertPublic(doc, req.user!.id)));
}

export async function getAlert(req: Request, res: Response) {
  const doc = await SafetyAlert.findById(req.params.id).lean();
  if (!doc) throw ApiError.notFound('Alert not found');
  return ok(res, alertPublic(doc, req.user!.id));
}

export async function createAlert(req: Request, res: Response) {
  const { title, description, category, severity, location, active } = req.body;
  const doc = await SafetyAlert.create({
    title,
    description,
    category,
    severity,
    location: location || undefined,
    active: active !== false,
    publishedAt: new Date(),
    createdBy: req.user!.id,
  });

  const data = alertPublic(doc, req.user!.id);
  if (data.active) {
    emitToAll('alert:new', data);
    await notifyAllStudents({
      type: 'alert',
      title: `${severity === 'critical' ? 'Critical alert' : 'Campus alert'}: ${title}`,
      message: description.slice(0, 180),
      data: { alertId: String(doc._id) },
    });
  }
  emitToStaff('alert:update', data);
  await logAudit({
    actorId: req.user!.id,
    action: 'ALERT_CREATED',
    entityType: 'SafetyAlert',
    entityId: String(doc._id),
    meta: { category, severity, active: data.active },
    ip: req.ip,
  });
  return created(res, data, 'Safety alert published');
}

export async function updateAlert(req: Request, res: Response) {
  const doc = await SafetyAlert.findById(req.params.id);
  if (!doc) throw ApiError.notFound('Alert not found');

  const fields = ['title', 'description', 'category', 'severity', 'location', 'active'] as const;
  for (const field of fields) {
    if (req.body[field] !== undefined) {
      (doc as any)[field] = field === 'location' ? req.body[field] || undefined : req.body[field];
    }
  }
  const wasActive = doc.active;
  await doc.save();

  const data = alertPublic(doc, req.user!.id);
  emitToAll('alert:update', data);
  emitToStaff('alert:update', data);
  if (!wasActive && data.active) {
    await notifyAllStudents({
      type: 'alert',
      title: `Campus alert: ${doc.title}`,
      message: doc.description.slice(0, 180),
      data: { alertId: String(doc._id) },
    });
  }
  await logAudit({
    actorId: req.user!.id,
    action: 'ALERT_UPDATED',
    entityType: 'SafetyAlert',
    entityId: String(doc._id),
    meta: { active: data.active },
    ip: req.ip,
  });
  return ok(res, data, 'Safety alert updated');
}

export async function deleteAlert(req: Request, res: Response) {
  const doc = await SafetyAlert.findByIdAndDelete(req.params.id);
  if (!doc) throw ApiError.notFound('Alert not found');
  emitToAll('alert:removed', { id: req.params.id });
  await logAudit({
    actorId: req.user!.id,
    action: 'ALERT_DELETED',
    entityType: 'SafetyAlert',
    entityId: req.params.id,
    ip: req.ip,
  });
  return ok(res, { id: req.params.id }, 'Safety alert deleted');
}

export async function markAlertRead(req: Request, res: Response) {
  const doc = await SafetyAlert.findByIdAndUpdate(
    req.params.id,
    { $addToSet: { readBy: req.user!.id } },
    { new: true },
  ).lean();
  if (!doc) throw ApiError.notFound('Alert not found');
  return ok(res, alertPublic(doc, req.user!.id), 'Alert marked as read');
}
