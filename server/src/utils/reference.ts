import { randomInt } from 'node:crypto';

export function makeReference(prefix: string, digits = 5): string {
  const max = 10 ** digits;
  const min = 10 ** (digits - 1);
  return `${prefix}-${randomInt(min, max)}`;
}
