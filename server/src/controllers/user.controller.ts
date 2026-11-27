import type { Request, Response } from 'express';
import { User } from '../models/user.model';
import { ApiError } from '../utils/ApiError';
import { ok } from '../utils/responses';
import { staffPublic, userPublic } from '../utils/serializers';
import { logAudit } from '../services/audit.service';

export async function updateMe(req: Request, res: Response) {
  const user = await User.findById(req.user!.id);
  if (!user) throw ApiError.notFound('Account not found');

  const { name, phone, department, avatarUrl, language, privacy, accessibility } = req.body;
  if (name !== undefined) user.name = name;
  if (phone !== undefined) user.phone = phone || undefined;
  if (department !== undefined) user.department = department || undefined;
  if (avatarUrl !== undefined) user.avatarUrl = avatarUrl || undefined;
  if (language !== undefined) user.language = language;
  if (privacy !== undefined) {
    user.privacy = {
      shareLocationByDefault: privacy.shareLocationByDefault,
      allowAnonymousReports: privacy.allowAnonymousReports,
    };
  }
  if (accessibility !== undefined) {
    user.accessibility = {
      textScale: accessibility.textScale,
      highContrast: accessibility.highContrast,
      reducedMotion: accessibility.reducedMotion,
    };
  }

  await user.save();
  await logAudit({
    actorId: String(user._id),
    action: 'PROFILE_UPDATED',
    entityType: 'User',
    entityId: String(user._id),
    ip: req.ip,
  });
  return ok(res, userPublic(user), 'Profile updated');
}

export async function savePushToken(req: Request, res: Response) {
  const token = req.body?.token;
  if (token !== null && (typeof token !== 'string' || token.length > 300)) {
    throw ApiError.badRequest('Invalid push token');
  }
  await User.updateOne({ _id: req.user!.id }, { $set: { pushToken: token || null } });
  return ok(res, { saved: true }, 'Push notifications updated');
}

export async function staffDirectory(req: Request, res: Response) {
  const users = await User.find({
    role: { $in: ['security', 'medical', 'admin'] },
    isActive: true,
  })
    .select('name role phone department isActive createdAt')
    .sort({ role: 1, name: 1 })
    .lean();
  return ok(res, users.map(staffPublic));
}
