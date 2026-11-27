import type { Response } from 'express';
import type { PaginationMeta } from '@campus/shared';

export function ok<T>(res: Response, data: T, message = 'OK', status = 200) {
  return res.status(status).json({ success: true, message, data });
}

export function created<T>(res: Response, data: T, message = 'Created successfully') {
  return res.status(201).json({ success: true, message, data });
}

export function paginated<T>(
  res: Response,
  items: T[],
  meta: PaginationMeta,
  message = 'OK',
) {
  return res.status(200).json({ success: true, message, data: items, meta });
}

export function buildMeta(page: number, limit: number, total: number): PaginationMeta {
  return {
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}
