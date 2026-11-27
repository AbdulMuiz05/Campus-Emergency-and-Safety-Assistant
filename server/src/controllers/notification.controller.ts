import type { Request, Response } from 'express';
import { Notification } from '../models/notification.model';
import { ApiError } from '../utils/ApiError';
import { ok } from '../utils/responses';
import { notificationPublic } from '../utils/serializers';

export async function listNotifications(req: Request, res: Response) {
  const [items, unreadCount] = await Promise.all([
    Notification.find({ user: req.user!.id }).sort({ createdAt: -1 }).limit(50).lean(),
    Notification.countDocuments({ user: req.user!.id, read: false }),
  ]);
  return ok(res, { items: items.map(notificationPublic), unreadCount });
}

export async function markNotificationRead(req: Request, res: Response) {
  const doc = await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.user!.id },
    { $set: { read: true } },
    { new: true },
  ).lean();
  if (!doc) throw ApiError.notFound('Notification not found');
  return ok(res, notificationPublic(doc), 'Notification marked as read');
}

export async function markAllNotificationsRead(req: Request, res: Response) {
  const result = await Notification.updateMany({ user: req.user!.id, read: false }, { $set: { read: true } });
  return ok(res, { updated: result.modifiedCount }, 'All notifications marked as read');
}
