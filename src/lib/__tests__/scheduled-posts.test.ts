import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isScheduledPostDue } from '../scheduledPosts';

const now = Date.UTC(2026, 11, 31, 9, 0, 0);

describe('isScheduledPostDue', () => {
  it('is due when the saved milliseconds are now or earlier', () => {
    expect(isScheduledPostDue(now, now)).toBe(true);
    expect(isScheduledPostDue(now - 60_000, now)).toBe(true);
  });

  it('is not due when the time is in the future', () => {
    expect(isScheduledPostDue(now + 60_000, now)).toBe(false);
  });

  it('accepts a Firestore Timestamp-like value', () => {
    expect(isScheduledPostDue({ toMillis: () => now - 1 }, now)).toBe(true);
    expect(isScheduledPostDue({ toMillis: () => now + 1 }, now)).toBe(false);
  });

  it('is not due when the time is missing or not a time', () => {
    for (const v of [undefined, null, '', 'tomorrow', Number.NaN, {}]) expect(isScheduledPostDue(v, now)).toBe(false);
  });
});

describe('cron revalidate query', () => {
  it('filters on status alone, so it needs no composite index', () => {
    const route = readFileSync(join(__dirname, '..', '..', 'app', 'api', 'cron', 'revalidate', 'route.ts'), 'utf8');
    expect(route).toContain(".where('status', '==', 'scheduled').get()");
    expect(route).not.toContain("where('scheduledFor'");
  });
});
