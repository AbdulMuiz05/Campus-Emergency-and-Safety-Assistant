import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { ZodError, type ZodTypeAny } from 'zod';
import { ApiError } from '../utils/ApiError';

function formatZodError(error: ZodError) {
  return error.issues.map((issue) => ({
    path: issue.path.join('.'),
    message: issue.message,
  }));
}

export function validateBody(schema: ZodTypeAny): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction) => {
    try {
      req.body = schema.parse(req.body ?? {});
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        return next(ApiError.badRequest('Please check the highlighted fields', formatZodError(error)));
      }
      next(error);
    }
  };
}

export function validateQuery(schema: ZodTypeAny): RequestHandler {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      res.locals.query = schema.parse(req.query ?? {});
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        return next(ApiError.badRequest('Invalid query parameters', formatZodError(error)));
      }
      next(error);
    }
  };
}
