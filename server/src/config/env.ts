import os from 'node:os';
import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config();

const nodeEnv = process.env.NODE_ENV ?? 'development';
const isProduction = nodeEnv === 'production';
const isTest = nodeEnv === 'test';
const isVercel = Boolean(process.env.VERCEL);

const port = Number(process.env.PORT ?? 4000);
const jwtSecret = process.env.JWT_SECRET?.trim() ?? '';

if (isProduction && !jwtSecret) {
  throw new Error('JWT_SECRET must be set in production');
}
if (isProduction && !process.env.MONGODB_URI) {
  throw new Error('MONGODB_URI must be set in production');
}

const splitList = (value?: string) =>
  (value ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

const clientUrls = Array.from(
  new Set([...splitList(process.env.CLIENT_URL), ...splitList(process.env.ADMIN_URL), 'http://localhost:5173']),
);

export const env = {
  nodeEnv,
  isProduction,
  isTest,
  isVercel,
  port,
  mongoUri: process.env.MONGODB_URI?.trim() ?? '',
  jwtSecret: jwtSecret || 'dev-only-insecure-secret-do-not-use-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '1d',
  jwtRememberExpiresIn: process.env.JWT_REMEMBER_EXPIRES_IN ?? '7d',
  clientUrls,
  apiUrl: (process.env.API_URL ?? `http://localhost:${port}`).replace(/\/$/, ''),
  allowedEmailDomains: splitList(process.env.ALLOWED_EMAIL_DOMAINS).map((d) => d.toLowerCase()),
  uploadDir: path.resolve(isVercel ? os.tmpdir() : process.cwd(), process.env.UPLOAD_DIR ?? 'uploads'),
  maxUploadMb: Number(process.env.MAX_UPLOAD_MB ?? 10),
  smtp: {
    host: process.env.SMTP_HOST ?? '',
    port: Number(process.env.SMTP_PORT ?? 587),
    user: process.env.SMTP_USER ?? '',
    pass: process.env.SMTP_PASS ?? '',
    from: process.env.EMAIL_FROM ?? 'Campus Safety <no-reply@campus-safety.local>',
  },
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME ?? '',
    apiKey: process.env.CLOUDINARY_API_KEY ?? '',
    apiSecret: process.env.CLOUDINARY_API_SECRET ?? '',
  },
  expoAccessToken: process.env.EXPO_ACCESS_TOKEN ?? '',
};

export const isCloudinaryConfigured = Boolean(
  env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret,
);
