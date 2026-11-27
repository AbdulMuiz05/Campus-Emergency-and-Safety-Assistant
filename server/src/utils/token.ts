import jwt, { type SignOptions } from 'jsonwebtoken';
import type { Role } from '@campus/shared';
import { env } from '../config/env';

export interface TokenPayload {
  sub: string;
  role: Role;
}

export function signToken(user: { _id: any; role: Role }, remember = false): string {
  const payload: TokenPayload = { sub: String(user._id), role: user.role };
  return jwt.sign(payload, env.jwtSecret, {
    expiresIn: (remember ? env.jwtRememberExpiresIn : env.jwtExpiresIn) as SignOptions['expiresIn'],
  });
}

export function verifyToken(token: string): TokenPayload {
  return jwt.verify(token, env.jwtSecret) as TokenPayload;
}
