import type { Request, Response } from 'express';
import { INCIDENT_CATEGORIES } from '@campus/shared';
import { IncidentReport } from '../models/incident.model';
import { ApiError } from '../utils/ApiError';
import { buildMeta, created, ok, paginated } from '../utils/responses';
import { incidentPublic } from '../utils/serializers';
import { escapeRegex, getListQuery, sortOption } from '../utils/query';
import { makeReference } from '../utils/reference';
import { emitToStaff, emitToUser } from '../services/realtime.service';
import { notifyStaff, notifyUser } from '../services/notification.service';
import { logAudit } from '../services/audit.service';

const populateIncident = (query: any) =>
  query
    .populate('reportedBy', 'name studentId')
    .populate('assignedTo', 'name phone role')
    .populate('updates.by', 'name');

const categoryLabel = (category: string) =>
  INCIDENT_CATEGORIES.find((c) => c.value === category)?.label ?? 'Incident';

export async function createIncident(req: Request, res: Response) {
  const { category, description, happenedAt, location, anonymous, imageUrls } = req.body;
  const doc = await IncidentReport.create({
    referenceId: makeReference('INC'),
    reportedBy: req.user!.id,
    anonymous: Boolean(anonymous),
    category,
    description,
    happenedAt: new Date(happenedAt),
    location,
    images: imageUrls ?? [],
    status: 'submitted',
    updates: [
      {
        message: 'Report submitted',
        at: new Date(),
      },
    ],
  });

  const data = incidentPublic(await populateIncident(IncidentReport.findById(doc._id)), {
    viewerId: req.user!.id,
    isStaff: false,
  });
  emitToStaff('incident:new', data);
  await notifyStaff({
    roles: ['security', 'admin'],
    type: 'incident',
    title: `New incident report: ${categoryLabel(category)}`,
    message: `${anonymous ? 'An anonymous student' : req.user!.name} reported ${categoryLabel(
      category,
    ).toLowerCase()} at ${location}.`,
    data: { incidentId: String(doc._id), referenceId: doc.referenceId },
  });
  await logAudit({
    actorId: req.user!.id,
    action: 'INCIDENT_CREATED',
    entityType: 'IncidentReport',
    entityId: String(doc._id),
    meta: { category, anonymous: Boolean(anonymous), referenceId: doc.referenceId },
    ip: req.ip,
  });

  return created(res, data, 'Incident reported successfully');
}

export async function listMyIncidents(req: Request, res: Response) {
  const items = await populateIncident(
    IncidentReport.find({ reportedBy: req.user!.id }).sort({ createdAt: -1 }).limit(50),
  ).lean();
  return ok(
    res,
    items.map((doc: any) => incidentPublic(doc, { viewerId: req.user!.id, isStaff: false })),
  );
}

export async function getIncident(req: Request, res: Response) {
  const doc = await populateIncident(IncidentReport.findById(req.params.id));
  if (!doc) throw ApiError.notFound('Incident report not found');
  const isOwner = String(doc.reportedBy?._id) === req.user!.id;
  const isStaff = req.user!.role !== 'student';
  if (!isOwner && !isStaff) throw ApiError.forbidden();
  return ok(res, incidentPublic(doc, { viewerId: req.user!.id, isStaff }));
}

export async function listIncidents(req: Request, res: Response) {
  const { page, limit, search, sort, order } = getListQuery(res);
  const { status, category } = req.query as Record<string, string | undefined>;

  const filter: Record<string, any> = {};
  if (status && status !== 'all') {
    filter.status = status.includes(',') ? { $in: status.split(',') } : status;
  }
  if (category && category !== 'all') filter.category = category;
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ referenceId: rx }, { description: rx }, { location: rx }];
  }

  const [total, items] = await Promise.all([
    IncidentReport.countDocuments(filter),
    populateIncident(
      IncidentReport.find(filter)
        .sort(sortOption(sort, order, ['createdAt', 'status']) as any)
        .skip((page - 1) * limit)
        .limit(limit),
    ).lean(),
  ]);

  return paginated(
    res,
    items.map((doc: any) => incidentPublic(doc, { viewerId: req.user!.id, isStaff: true })),
    buildMeta(page, limit, total),
  );
}

export async function addIncidentUpdate(req: Request, res: Response) {
  const doc = await IncidentReport.findById(req.params.id);
  if (!doc) throw ApiError.notFound('Incident report not found');
  const { status, message } = req.body;

  if (status) {
    doc.status = status;
    if (status === 'assigned' && !doc.assignedTo) doc.assignedTo = req.user!.id as any;
    if (status === 'investigating' && !doc.assignedTo) doc.assignedTo = req.user!.id as any;
  }
  doc.updates.push({ message, at: new Date(), by: req.user!.id as any });
  await doc.save();

  const data = incidentPublic(await populateIncident(IncidentReport.findById(doc._id)), {
    viewerId: req.user!.id,
    isStaff: true,
  });
  emitToStaff('incident:update', data);
  emitToUser(String(doc.reportedBy), 'incident:update', data);
  if (status) {
    await notifyUser({
      userId: String(doc.reportedBy),
      type: 'incident_status',
      title: 'Incident report updated',
      message: `Your report ${doc.referenceId} is now "${status.replace(/_/g, ' ')}".`,
      data: { incidentId: String(doc._id), referenceId: doc.referenceId, status },
    });
  }
  await logAudit({
    actorId: req.user!.id,
    action: 'INCIDENT_UPDATED',
    entityType: 'IncidentReport',
    entityId: String(doc._id),
    meta: { status: status ?? 'note', message },
    ip: req.ip,
  });
  return ok(res, data, 'Incident updated');
}
