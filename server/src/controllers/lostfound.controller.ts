import type { Request, Response } from 'express';
import { LostFoundItem } from '../models/lostfound.model';
import { ClaimRequest } from '../models/claim.model';
import { ApiError } from '../utils/ApiError';
import { buildMeta, created, ok, paginated } from '../utils/responses';
import { claimPublic, itemPublic } from '../utils/serializers';
import { escapeRegex, getListQuery, sortOption } from '../utils/query';
import { makeReference } from '../utils/reference';
import { emitToStaff } from '../services/realtime.service';
import { logAudit } from '../services/audit.service';

const populateItem = (query: any) => query.populate('reportedBy', 'name');

export async function listItems(req: Request, res: Response) {
  const { page, limit, search, sort, order } = getListQuery(res);
  const { type, category, status, location, from, to, reporter } = req.query as Record<
    string,
    string | undefined
  >;

  const filter: Record<string, any> = {};
  if (type === 'lost' || type === 'found') filter.type = type;
  if (category && category !== 'all') filter.category = category;
  if (status && status !== 'all') {
    filter.status = status.includes(',') ? { $in: status.split(',') } : status;
  }
  if (reporter === 'me') filter.reportedBy = req.user!.id;
  if (location) filter.location = new RegExp(escapeRegex(location), 'i');
  if (from || to) {
    filter.occurredAt = {};
    if (from) filter.occurredAt.$gte = new Date(from);
    if (to) filter.occurredAt.$lte = new Date(to);
  }
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: rx }, { description: rx }, { brand: rx }, { location: rx }];
  }

  const [total, items] = await Promise.all([
    LostFoundItem.countDocuments(filter),
    populateItem(
      LostFoundItem.find(filter)
        .sort(sortOption(sort, order, ['createdAt', 'occurredAt', 'name']) as any)
        .skip((page - 1) * limit)
        .limit(limit),
    ).lean(),
  ]);

  return paginated(
    res,
    items.map((item: any) => itemPublic(item, req.user)),
    buildMeta(page, limit, total),
  );
}

export async function listMyItems(req: Request, res: Response) {
  const items = await populateItem(
    LostFoundItem.find({ reportedBy: req.user!.id }).sort({ createdAt: -1 }).limit(50),
  ).lean();
  return ok(res, items.map((item: any) => itemPublic(item, req.user)));
}

export async function createItem(req: Request, res: Response) {
  const {
    type,
    name,
    category,
    description,
    color,
    brand,
    location,
    currentLocation,
    occurredAt,
    contactPreference,
    imageUrls,
  } = req.body;

  const doc = await LostFoundItem.create({
    referenceId: makeReference('LF'),
    type,
    name,
    category,
    description,
    color: color || undefined,
    brand: brand || undefined,
    location,
    currentLocation: currentLocation || undefined,
    occurredAt: new Date(occurredAt),
    images: imageUrls ?? [],
    status: 'available',
    contactPreference: contactPreference || undefined,
    reportedBy: req.user!.id,
  });

  const populated = await populateItem(LostFoundItem.findById(doc._id));
  const data = itemPublic(populated, req.user);
  emitToStaff('lostfound:new', itemPublic(populated));
  await logAudit({
    actorId: req.user!.id,
    action: type === 'lost' ? 'LOST_ITEM_REPORTED' : 'FOUND_ITEM_REPORTED',
    entityType: 'LostFoundItem',
    entityId: String(doc._id),
    meta: { type, referenceId: doc.referenceId },
    ip: req.ip,
  });
  return created(res, data, type === 'lost' ? 'Lost item reported successfully' : 'Found item reported successfully');
}

export async function getItem(req: Request, res: Response) {
  const doc = await populateItem(LostFoundItem.findById(req.params.id));
  if (!doc) throw ApiError.notFound('Item not found');
  const myClaim = await ClaimRequest.findOne({ item: doc._id, claimant: req.user!.id })
    .sort({ createdAt: -1 })
    .populate('reviewedBy', 'name');
  const claimCount = await ClaimRequest.countDocuments({ item: doc._id });
  return ok(res, {
    ...itemPublic(doc, req.user),
    myClaim: myClaim ? claimPublic(myClaim) : null,
    claimCount,
  });
}

export async function updateItem(req: Request, res: Response) {
  const doc = await LostFoundItem.findById(req.params.id);
  if (!doc) throw ApiError.notFound('Item not found');
  const isOwner = String(doc.reportedBy) === req.user!.id;
  const isAdmin = req.user!.role === 'admin';
  if (!isOwner && !isAdmin) throw ApiError.forbidden();
  if (!isAdmin && doc.status !== 'available') {
    throw ApiError.badRequest('This item can no longer be edited because a claim is in progress');
  }

  const fields = [
    'name',
    'category',
    'description',
    'color',
    'brand',
    'location',
    'currentLocation',
    'contactPreference',
    'imageUrls',
  ] as const;
  for (const field of fields) {
    if (req.body[field] !== undefined) {
      const key = field === 'imageUrls' ? 'images' : field;
      (doc as any)[key] = req.body[field] || undefined;
    }
  }
  if (req.body.occurredAt) doc.occurredAt = new Date(req.body.occurredAt);
  await doc.save();

  const populated = await populateItem(LostFoundItem.findById(doc._id));
  const data = itemPublic(populated, req.user);
  emitToStaff('lostfound:update', itemPublic(populated));
  await logAudit({
    actorId: req.user!.id,
    action: 'LOSTFOUND_UPDATED',
    entityType: 'LostFoundItem',
    entityId: String(doc._id),
    ip: req.ip,
  });
  return ok(res, data, 'Item updated');
}

export async function deleteItem(req: Request, res: Response) {
  const doc = await LostFoundItem.findById(req.params.id);
  if (!doc) throw ApiError.notFound('Item not found');
  const isOwner = String(doc.reportedBy) === req.user!.id;
  const isAdmin = req.user!.role === 'admin';
  if (!isOwner && !isAdmin) throw ApiError.forbidden();
  if (!isAdmin && ['claim_requested', 'under_verification', 'returned'].includes(doc.status)) {
    throw ApiError.badRequest('This item has an active claim and cannot be deleted');
  }

  await ClaimRequest.deleteMany({ item: doc._id });
  await doc.deleteOne();
  emitToStaff('lostfound:removed', { id: req.params.id });
  await logAudit({
    actorId: req.user!.id,
    action: 'LOSTFOUND_DELETED',
    entityType: 'LostFoundItem',
    entityId: req.params.id,
    ip: req.ip,
  });
  return ok(res, { id: req.params.id }, 'Item deleted');
}
