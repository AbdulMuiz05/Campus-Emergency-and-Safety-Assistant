import { describe, expect, it } from 'vitest';
import {
  cn,
  formatCountdown,
  formatDate,
  formatDateTime,
  generatePassword,
  initials,
  relativeTime,
} from './utils';

describe('cn', () => {
  it('joins truthy class names', () => {
    expect(cn('a', false, undefined, 'b', null)).toBe('a b');
  });

  it('returns an empty string when nothing is provided', () => {
    expect(cn()).toBe('');
  });
});

describe('initials', () => {
  it('uses the first two words', () => {
    expect(initials('Areena Malik')).toBe('AM');
  });

  it('ignores extra whitespace and empty parts', () => {
    expect(initials('  dr.  sana   raza ')).toBe('DS');
  });

  it('handles a single name', () => {
    expect(initials('Cher')).toBe('C');
  });
});

describe('formatDate / formatDateTime', () => {
  it('formats a valid date', () => {
    expect(formatDate(new Date(2026, 10, 27))).toBe('27 Nov 2026');
  });

  it('returns a dash for empty input', () => {
    expect(formatDate(null)).toBe('-');
    expect(formatDateTime(undefined)).toBe('-');
  });

  it('returns a dash for invalid input', () => {
    expect(formatDate('not-a-date')).toBe('-');
  });

  it('includes the time for formatDateTime', () => {
    const result = formatDateTime(new Date(2026, 10, 27, 14, 5));
    expect(result).toContain('27 Nov 2026');
    expect(result).toContain('14:05');
  });
});

describe('relativeTime', () => {
  const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000);

  it('reports very recent timestamps as "Just now"', () => {
    expect(relativeTime(new Date())).toBe('Just now');
  });

  it('reports minutes', () => {
    expect(relativeTime(minutesAgo(5))).toBe('5 min ago');
  });

  it('reports singular hours', () => {
    expect(relativeTime(minutesAgo(60))).toBe('1 hr ago');
  });

  it('reports plural hours', () => {
    expect(relativeTime(minutesAgo(180))).toBe('3 hrs ago');
  });

  it('reports days under a week', () => {
    expect(relativeTime(minutesAgo(60 * 24 * 3))).toBe('3 days ago');
  });

  it('falls back to an absolute date after a week', () => {
    expect(relativeTime(minutesAgo(60 * 24 * 10))).toMatch(/\d{2} \w{3} \d{4}/);
  });

  it('handles empty input', () => {
    expect(relativeTime(undefined)).toBe('-');
  });
});

describe('formatCountdown', () => {
  it('formats minutes and seconds under an hour', () => {
    expect(formatCountdown(125_000)).toBe('02:05');
  });

  it('formats hours when needed', () => {
    expect(formatCountdown(3_725_000)).toBe('01:02:05');
  });

  it('clamps negatives to zero', () => {
    expect(formatCountdown(-5000)).toBe('00:00');
  });
});

describe('generatePassword', () => {
  it('produces a password with a letter and a number', () => {
    const password = generatePassword();
    expect(password).toMatch(/[a-zA-Z]/);
    expect(password).toMatch(/\d/);
    expect(password.length).toBeGreaterThanOrEqual(10);
  });
});
