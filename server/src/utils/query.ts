import type { ListQuery } from '@campus/shared';

export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function getListQuery(res: { locals: Record<string, any> }): ListQuery {
  return res.locals.query as ListQuery;
}

export function sortOption(
  sort: string | undefined,
  order: 'asc' | 'desc',
  allowed: string[] = ['createdAt', 'updatedAt', 'status', 'severity', 'name'],
): Record<string, 1 | -1> {
  const key = sort && allowed.includes(sort) ? sort : 'createdAt';
  return { [key]: order === 'asc' ? 1 : -1 };
}
