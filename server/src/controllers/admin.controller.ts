import bcrypt from 'bcryptjs';
import type { Request, Response } from 'express';
import { AuditLog } from '../models/audit.model';
import { ClaimRequest } from '../models/claim.model';
import { EmergencyRequest } from '../models/emergency.model';
import { IncidentReport } from '../models/incident.model';
import { LostFoundItem } from '../models/lostfound.model';
import { MedicalRequest } from '../models/medical.model';
import { Notification } from '../models/notification.model';
import { SafetyTimer } from '../models/timer.model';
import { TrustedContact } from '../models/contact.model';
import { User } from '../models/user.model';
import { ApiError } from '../utils/ApiError';
import { buildMeta, created, ok, paginated } from '../utils/responses';
import { auditPublic, staffPublic, userPublic } from '../utils/serializers';
import { escapeRegex, getListQuery, sortOption } from '../utils/query';
import { logAudit } from '../services/audit.service';

export async function listUsers(req: Request, res: Response) {
  const { page, limit, search, sort, order } = getListQuery(res);
  const { role, active } = req.query as Record<string, string | undefined>;

  const filter: Record<string, any> = {};
  if (role && role !== 'all') {
    filter.role = role.includes(',') ? { $in: role.split(',') } : role;
  }
  if (active === 'true') filter.isActive = true;
  if (active === 'false') filter.isActive = false;
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { studentId: rx }, { department: rx }];
  }

  const [total, users] = await Promise.all([
    User.countDocuments(filter),
    User.find(filter)
      .sort(sortOption(sort, order, ['createdAt', 'name', 'lastLoginAt']) as any)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
  ]);

  return paginated(res, users.map(userPublic), buildMeta(page, limit, total));
}

export async function createStaff(req: Request, res: Response) {
  const { name, email, password, role, phone, department } = req.body;
  const existing = await User.findOne({ email });
  if (existing) throw ApiError.conflict('An account with this email already exists');

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    name,
    email,
    passwordHash,
    role,
    phone: phone || undefined,
    department: department || undefined,
  });

  await logAudit({
    actorId: req.user!.id,
    action: 'STAFF_CREATED',
    entityType: 'User',
    entityId: String(user._id),
    meta: { role, email },
    ip: req.ip,
  });
  return created(res, staffPublic(user), 'Staff account created');
}

export async function updateUser(req: Request, res: Response) {
  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound('User not found');

  const { name, role, isActive, phone, department } = req.body;
  if (String(user._id) === req.user!.id) {
    if (role !== undefined && role !== user.role) {
      throw ApiError.badRequest('You cannot change your own role');
    }
    if (isActive === false) throw ApiError.badRequest('You cannot deactivate your own account');
  }

  if (name !== undefined) user.name = name;
  if (role !== undefined) user.role = role;
  if (isActive !== undefined) user.isActive = isActive;
  if (phone !== undefined) user.phone = phone || undefined;
  if (department !== undefined) user.department = department || undefined;
  await user.save();

  await logAudit({
    actorId: req.user!.id,
    action: 'USER_UPDATED',
    entityType: 'User',
    entityId: String(user._id),
    meta: { role: user.role, isActive: user.isActive },
    ip: req.ip,
  });
  return ok(res, userPublic(user), 'User updated');
}

export async function deleteUser(req: Request, res: Response) {
  if (req.params.id === req.user!.id) throw ApiError.badRequest('You cannot delete your own account');
  const user = await User.findById(req.params.id);
  if (!user) throw ApiError.notFound('User not found');

  const hard = req.query.hard === 'true';
  if (!hard) {
    user.isActive = false;
    await user.save();
    await logAudit({
      actorId: req.user!.id,
      action: 'USER_DEACTIVATED',
      entityType: 'User',
      entityId: String(user._id),
      ip: req.ip,
    });
    return ok(res, userPublic(user), 'User deactivated');
  }

  const [emergencies, medical, incidents, items, claims] = await Promise.all([
    EmergencyRequest.countDocuments({ student: user._id }),
    MedicalRequest.countDocuments({ student: user._id }),
    IncidentReport.countDocuments({ reportedBy: user._id }),
    LostFoundItem.countDocuments({ reportedBy: user._id }),
    ClaimRequest.countDocuments({ claimant: user._id }),
  ]);
  if (emergencies + medical + incidents + items + claims > 0) {
    throw ApiError.badRequest(
      'This user has associated records. Deactivate the account instead to preserve emergency history.',
    );
  }

  await Promise.all([
    TrustedContact.deleteMany({ owner: user._id }),
    Notification.deleteMany({ user: user._id }),
    SafetyTimer.deleteMany({ user: user._id }),
  ]);
  await user.deleteOne();
  await logAudit({
    actorId: req.user!.id,
    action: 'USER_DELETED',
    entityType: 'User',
    entityId: req.params.id,
    meta: { email: user.email, role: user.role },
    ip: req.ip,
  });
  return ok(res, { id: req.params.id }, 'User deleted');
}

export async function listAuditLogs(req: Request, res: Response) {
  const { page, limit, search } = getListQuery(res);
  const { action, entityType } = req.query as Record<string, string | undefined>;
  const filter: Record<string, any> = {};
  if (action && action !== 'all') filter.action = action;
  if (entityType && entityType !== 'all') filter.entityType = entityType;
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ action: rx }, { entityType: rx }, { entityId: rx }];
  }

  const [total, logs] = await Promise.all([
    AuditLog.countDocuments(filter),
    AuditLog.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate('actor', 'name role')
      .lean(),
  ]);

  return paginated(res, logs.map(auditPublic), buildMeta(page, limit, total));
}
