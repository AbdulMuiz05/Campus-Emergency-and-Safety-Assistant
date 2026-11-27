import { createHash, randomBytes } from 'node:crypto';
import type { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { env } from '../config/env';
import { User } from '../models/user.model';
import { ApiError } from '../utils/ApiError';
import { ok, created } from '../utils/responses';
import { signToken } from '../utils/token';
import { userPublic } from '../utils/serializers';
import { logAudit } from '../services/audit.service';
import { sendEmail } from '../services/email.service';

function assertAllowedDomain(email: string) {
  if (env.allowedEmailDomains.length === 0) return;
  const domain = email.split('@')[1]?.toLowerCase();
  if (!domain || !env.allowedEmailDomains.includes(domain)) {
    throw ApiError.badRequest(
      `Please use your university email address (${env.allowedEmailDomains.map((d) => '@' + d).join(', ')})`,
    );
  }
}

export async function register(req: Request, res: Response) {
  const { name, email, password, studentId, department, phone } = req.body;
  assertAllowedDomain(email);

  const existing = await User.findOne({ email });
  if (existing) throw ApiError.conflict('An account with this email already exists');

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    name,
    email,
    passwordHash,
    role: 'student',
    studentId: studentId || undefined,
    department: department || undefined,
    phone: phone || undefined,
    lastLoginAt: new Date(),
  });

  await logAudit({
    actorId: String(user._id),
    action: 'AUTH_REGISTER',
    entityType: 'User',
    entityId: String(user._id),
    ip: req.ip,
  });

  return created(
    res,
    { user: userPublic(user), token: signToken(user) },
    'Account created successfully. Welcome to Campus Safety!',
  );
}

export async function login(req: Request, res: Response) {
  const { email, password, remember } = req.body;
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) throw ApiError.unauthorized('Invalid email or password');
  if (!user.isActive) throw ApiError.forbidden('This account has been deactivated. Contact the administrator.');

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) throw ApiError.unauthorized('Invalid email or password');

  user.lastLoginAt = new Date();
  await user.save();

  await logAudit({
    actorId: String(user._id),
    action: 'AUTH_LOGIN',
    entityType: 'User',
    entityId: String(user._id),
    ip: req.ip,
  });

  return ok(
    res,
    { user: userPublic(user), token: signToken(user, Boolean(remember)) },
    'Signed in successfully',
  );
}

export async function me(req: Request, res: Response) {
  return ok(res, userPublic(req.user!.doc));
}

export async function logout(req: Request, res: Response) {
  await logAudit({
    actorId: req.user?.id,
    action: 'AUTH_LOGOUT',
    entityType: 'User',
    entityId: req.user?.id,
    ip: req.ip,
  });
  return ok(res, { loggedOut: true }, 'Signed out successfully');
}

export async function forgotPassword(req: Request, res: Response) {
  const { email } = req.body;
  const user = await User.findOne({ email });
  let devResetToken: string | undefined;

  if (user) {
    const token = randomBytes(32).toString('hex');
    const hash = createHash('sha256').update(token).digest('hex');
    user.resetTokenHash = hash;
    user.resetTokenExpiresAt = new Date(Date.now() + 60 * 60 * 1000);
    await user.save({ validateBeforeSave: false });

    const resetUrl = `${env.clientUrls[0]}/reset-password?token=${token}`;
    await sendEmail({
      to: user.email,
      subject: 'Reset your Campus Safety password',
      text: `Hello ${user.name},\n\nUse this link to reset your password within 1 hour:\n${resetUrl}\n\nIf you did not request this, you can ignore this email.`,
    });
    if (!env.isProduction) devResetToken = token;
  }

  return ok(
    res,
    devResetToken ? { devResetToken } : {},
    'If an account exists for that email, a password reset link has been sent.',
  );
}

export async function resetPassword(req: Request, res: Response) {
  const { token, password } = req.body;
  const hash = createHash('sha256').update(token).digest('hex');
  const user = await User.findOne({
    resetTokenHash: hash,
    resetTokenExpiresAt: { $gt: new Date() },
  }).select('+passwordHash +resetTokenHash +resetTokenExpiresAt');

  if (!user) throw ApiError.badRequest('This reset link is invalid or has expired. Request a new one.');

  user.passwordHash = await bcrypt.hash(password, 10);
  user.resetTokenHash = undefined;
  user.resetTokenExpiresAt = undefined;
  await user.save({ validateBeforeSave: false });

  await logAudit({
    actorId: String(user._id),
    action: 'AUTH_PASSWORD_RESET',
    entityType: 'User',
    entityId: String(user._id),
    ip: req.ip,
  });

  return ok(res, { reset: true }, 'Password updated. You can now sign in.');
}

export async function changePassword(req: Request, res: Response) {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user!.id).select('+passwordHash');
  if (!user) throw ApiError.notFound('Account not found');

  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) throw ApiError.badRequest('Your current password is incorrect');

  user.passwordHash = await bcrypt.hash(newPassword, 10);
  await user.save({ validateBeforeSave: false });

  await logAudit({
    actorId: String(user._id),
    action: 'AUTH_PASSWORD_CHANGED',
    entityType: 'User',
    entityId: String(user._id),
    ip: req.ip,
  });

  return ok(res, { changed: true }, 'Password changed successfully');
}
