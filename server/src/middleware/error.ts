import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import mongoose from 'mongoose';
import { ZodError } from 'zod';
import { env } from '../config/env';
import { ApiError } from '../utils/ApiError';

export function notFound(req: Request, _res: Response, next: NextFunction) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

export function errorHandler(err: any, req: Request, res: Response, _next: NextFunction) {
  let status = err instanceof ApiError ? err.statusCode : 500;
  let message: string = err?.message ?? 'Something went wrong';
  let details: unknown = err instanceof ApiError ? err.details : undefined;

  if (err instanceof ZodError) {
    status = 400;
    message = 'Please check the highlighted fields';
    details = err.issues.map((i) => ({ path: i.path.join('.'), message: i.message }));
  } else if (err instanceof multer.MulterError) {
    status = 400;
    message =
      err.code === 'LIMIT_FILE_SIZE'
        ? `File is too large. Maximum size is ${env.maxUploadMb}MB`
        : 'Upload failed. Please choose a different file.';
  } else if (err?.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyPattern ?? {})[0] ?? 'value';
    message = `That ${field} is already in use`;
  } else if (err instanceof mongoose.Error.ValidationError) {
    status = 400;
    message = Object.values(err.errors)[0]?.message ?? 'Validation failed';
  } else if (err instanceof mongoose.Error.CastError) {
    status = 400;
    message = 'Invalid identifier';
  } else if (err?.type === 'entity.parse.failed') {
    status = 400;
    message = 'Invalid JSON body';
  } else if (err?.name === 'JsonWebTokenError' || err?.name === 'TokenExpiredError') {
    status = 401;
    message = 'Your session has expired. Please sign in again.';
  }
  if (status >= 500) {
    console.error('[error]', err);
    if (env.isProduction) message = 'An unexpected error occurred. Please try again.';
  }

  res.status(status).json({
    success: false,
    message,
    ...(details ? { details } : {}),
    ...(env.isProduction || status < 500 ? {} : { stack: err?.stack }),
  });
}
