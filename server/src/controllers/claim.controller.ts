import type { Request, Response } from 'express';
import { LostFoundItem } from '../models/lostfound.model';
import { ClaimRequest } from '../models/claim.model';
import { ApiError } from '../utils/ApiError';
import { buildMeta, created, ok, paginated } from '../utils/responses';
import { claimPublic } from '../utils/serializers';
import { getListQuery, sortOption } from '../utils/query';
import { emitToStaff, emitToUser } from '../services/realtime.service';
import { notifyStaff, notifyUser } from '../services/notification.service';
import { logAudit } from '../services/audit.service';

const populateClaim = (query: any) =>
  query.populate('item', 'name status referenceId').populate('claimant', 'name email').populate('reviewedBy', 'name');

export async function createClaim(req: Request, res: Response) {
  const item = await LostFoundItem.findById(req.params.id);
  if (!item) throw ApiError.notFound('Item not found');
  if (String(item.reportedBy) === req.user!.id) {
    throw ApiError.badRequest('You cannot claim an item you reported');
  }
  if (['returned', 'closed'].includes(item.status)) {
    throw ApiError.badRequest('This item is no longer available for claims');
  }
  const existing = await ClaimRequest.findOne({
    item: item._id,
    claimant: req.user!.id,
    status: { $in: ['pending'] },
  });
  if (existing) throw ApiError.conflict('You already have a pending claim for this item');

  const claim = await ClaimRequest.create({
    item: item._id,
    claimant: req.user!.id,
    message: req.body.message,
    answer: req.body.answer || undefined,
    status: 'pending',
  });

  if (item.status === 'available') {
    item.status = 'claim_requested';
    await item.save();
  }

  const data = claimPublic(await populateClaim(ClaimRequest.findById(claim._id)));
  emitToStaff('claim:new', data);
  await notifyStaff({
    roles: ['admin', 'security'],
    type: 'claim',
    title: 'New Lost & Found claim',
    message: `${req.user!.name} submitted a claim for "${item.name}" (${item.referenceId}).`,
    data: { claimId: String(claim._id), itemId: String(item._id) },
  });
  await notifyUser({
    userId: String(item.reportedBy),
    type: 'claim',
    title: 'Someone claimed your item',
    message: `A claim was submitted for "${item.name}". Campus staff will verify it.`,
    data: { claimId: String(claim._id), itemId: String(item._id) },
  });
  await logAudit({
    actorId: req.user!.id,
    action: 'CLAIM_CREATED',
    entityType: 'ClaimRequest',
    entityId: String(claim._id),
    meta: { itemId: String(item._id) },
    ip: req.ip,
  });

  return created(res, data, 'Claim submitted successfully');
}

export async function listMyClaims(req: Request, res: Response) {
  const claims = await populateClaim(
    ClaimRequest.find({ claimant: req.user!.id }).sort({ createdAt: -1 }),
  ).lean();
  return ok(res, claims.map(claimPublic));
}

export async function listClaims(req: Request, res: Response) {
  const { page, limit, sort, order } = getListQuery(res);
  const { status } = req.query as Record<string, string | undefined>;
  const filter: Record<string, any> = {};
  if (status && status !== 'all') filter.status = status;

  const [total, claims] = await Promise.all([
    ClaimRequest.countDocuments(filter),
    populateClaim(
      ClaimRequest.find(filter)
        .sort(sortOption(sort, order) as any)
        .skip((page - 1) * limit)
        .limit(limit),
    ).lean(),
  ]);

  return paginated(res, claims.map(claimPublic), buildMeta(page, limit, total));
}

export async function reviewClaim(req: Request, res: Response) {
  const claim = await ClaimRequest.findById(req.params.id).populate('item', 'name status reportedBy');
  if (!claim) throw ApiError.notFound('Claim not found');
  if (claim.status !== 'pending') throw ApiError.badRequest('This claim has already been reviewed');

  const { status, note } = req.body;
  const item = claim.item as any;

  claim.status = status;
  claim.reviewNote = note || undefined;
  claim.reviewedBy = req.user!.id as any;
  claim.reviewedAt = new Date();
  await claim.save();

  if (status === 'approved' && item) {
    item.status = 'returned';
    await item.save();
    await ClaimRequest.updateMany(
      { item: item._id, _id: { $ne: claim._id }, status: 'pending' },
      {
        $set: {
          status: 'rejected',
          reviewNote: 'Another claim was approved',
          reviewedBy: req.user!.id,
          reviewedAt: new Date(),
        },
      },
    );
  } else if (item && item.status === 'claim_requested') {
    const remaining = await ClaimRequest.countDocuments({ item: item._id, status: 'pending' });
    if (remaining === 0) {
      item.status = 'available';
      await item.save();
    }
  }

  const data = claimPublic(await populateClaim(ClaimRequest.findById(claim._id)));
  emitToStaff('claim:update', data);
  emitToUser(String(claim.claimant), 'claim:update', data);
  await notifyUser({
    userId: String(claim.claimant),
    type: 'claim_status',
    title: status === 'approved' ? 'Claim approved' : 'Claim not approved',
    message:
      status === 'approved'
        ? `Your claim for "${item?.name ?? 'the item'}" was approved. Visit the Lost & Found desk with your student ID to collect it.`
        : `Your claim for "${item?.name ?? 'the item'}" was not approved.${note ? ` Reason: ${note}` : ''}`,
    data: { claimId: String(claim._id), status },
  });
  await logAudit({
    actorId: req.user!.id,
    action: 'CLAIM_REVIEWED',
    entityType: 'ClaimRequest',
    entityId: String(claim._id),
    meta: { status, note },
    ip: req.ip,
  });

  return ok(res, data, status === 'approved' ? 'Claim approved' : 'Claim rejected');
}
