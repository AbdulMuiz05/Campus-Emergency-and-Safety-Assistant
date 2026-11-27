import type { NextFunction, Request, Response } from 'express';
import type { Role } from '@campus/shared';
import { User } from '../models/user.model';
import { ApiError } from '../utils/ApiError';
import { verifyToken } from '../utils/token';

export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      throw ApiError.unauthorized('Authentication required');
    }
    const token = header.slice(7).trim();
    let payload;
    try {
      payload = verifyToken(token);
    } catch {
      throw ApiError.unauthorized('Your session has expired. Please sign in again.');
    }

    const user = await User.findById(payload.sub);
    if (!user) throw ApiError.unauthorized('Account not found');
    if (!user.isActive) throw ApiError.forbidden('This account has been deactivated');

    req.user = {
      id: String(user._id),
      role: user.role as Role,
      name: user.name,
      email: user.email,
      doc: user,
    };
    next();
  } catch (error) {
    next(error);
  }
}

export function authorize(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) return next(ApiError.unauthorized());
    if (!roles.includes(req.user.role)) {
      return next(ApiError.forbidden('You do not have permission to access this resource'));
    }
    next();
  };
}

export const staffOnly = authorize('security', 'medical', 'admin');
export const adminOnly = authorize('admin');
export const studentOnly = authorize('student');
