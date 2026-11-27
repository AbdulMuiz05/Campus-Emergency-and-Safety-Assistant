import type { Request, Response } from 'express';
import { SafetyTimer } from '../models/timer.model';
import { TrustedContact } from '../models/contact.model';
import { ApiError } from '../utils/ApiError';
import { created, ok } from '../utils/responses';
import { timerPublic } from '../utils/serializers';
import { emitToUser } from '../services/realtime.service';
import { logAudit } from '../services/audit.service';

const populateTimer = (query: any) => query.populate('trustedContact', 'name phone');

export async function createTimer(req: Request, res: Response) {
  const { durationMinutes, trustedContactId, shareLocation, destination } = req.body;

  let contact = null;
  if (trustedContactId) {
    contact = await TrustedContact.findOne({ _id: trustedContactId, owner: req.user!.id });
    if (!contact) throw ApiError.badRequest('Select one of your trusted contacts');
  }

  const active = await SafetyTimer.findOne({ user: req.user!.id, status: 'active' });
  if (active) throw ApiError.conflict('You already have an active safety timer');

  const now = new Date();
  const timer = await SafetyTimer.create({
    user: req.user!.id,
    durationMinutes,
    startedAt: now,
    expiresAt: new Date(now.getTime() + durationMinutes * 60_000),
    shareLocation: shareLocation !== false,
    destination: destination || undefined,
    trustedContact: contact?._id ?? null,
    status: 'active',
  });

  await logAudit({
    actorId: req.user!.id,
    action: 'SAFETY_TIMER_STARTED',
    entityType: 'SafetyTimer',
    entityId: String(timer._id),
    meta: { durationMinutes, destination: destination || null },
    ip: req.ip,
  });

  return created(
    res,
    timerPublic(await populateTimer(SafetyTimer.findById(timer._id))),
    'Safety timer started',
  );
}

export async function getActiveTimer(req: Request, res: Response) {
  const timer = await populateTimer(
    SafetyTimer.findOne({ user: req.user!.id, status: 'active' }).sort({ createdAt: -1 }),
  );
  return ok(res, timer ? timerPublic(timer) : null);
}

export async function listMyTimers(req: Request, res: Response) {
  const timers = await populateTimer(
    SafetyTimer.find({ user: req.user!.id }).sort({ createdAt: -1 }).limit(20),
  ).lean();
  return ok(res, timers.map(timerPublic));
}

export async function checkInTimer(req: Request, res: Response) {
  const timer = await SafetyTimer.findOne({ _id: req.params.id, user: req.user!.id });
  if (!timer) throw ApiError.notFound('Safety timer not found');
  if (timer.status !== 'active') throw ApiError.badRequest('This safety timer is no longer active');

  timer.status = req.body.status;
  await timer.save();
  emitToUser(req.user!.id, 'safety-timer:update', timerPublic(timer));

  await logAudit({
    actorId: req.user!.id,
    action: req.body.status === 'completed' ? 'SAFETY_TIMER_COMPLETED' : 'SAFETY_TIMER_CANCELLED',
    entityType: 'SafetyTimer',
    entityId: String(timer._id),
    ip: req.ip,
  });

  return ok(
    res,
    timerPublic(await populateTimer(SafetyTimer.findById(timer._id))),
    req.body.status === 'completed' ? 'Check-in confirmed. Stay safe!' : 'Safety timer cancelled',
  );
}

export async function extendTimer(req: Request, res: Response) {
  const minutes = Number(req.body?.minutes);
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 180) {
    throw ApiError.badRequest('Extension must be between 1 and 180 minutes');
  }
  const timer = await SafetyTimer.findOne({ _id: req.params.id, user: req.user!.id });
  if (!timer) throw ApiError.notFound('Safety timer not found');
  if (timer.status !== 'active') throw ApiError.badRequest('This safety timer is no longer active');

  const base = Math.max(Date.now(), timer.expiresAt.getTime());
  timer.expiresAt = new Date(base + minutes * 60_000);
  await timer.save();
  emitToUser(req.user!.id, 'safety-timer:update', timerPublic(timer));
  await logAudit({
    actorId: req.user!.id,
    action: 'SAFETY_TIMER_EXTENDED',
    entityType: 'SafetyTimer',
    entityId: String(timer._id),
    meta: { minutes },
    ip: req.ip,
  });
  return ok(res, timerPublic(await populateTimer(SafetyTimer.findById(timer._id))), `Timer extended by ${minutes} minutes`);
}
