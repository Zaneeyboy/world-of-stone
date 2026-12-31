import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/firebase', () => ({
  db: {},
}));

vi.mock('firebase/firestore', () => {
  class Timestamp {
    toMillis() {
      return 0;
    }
  }

  const fn = vi.fn();

  return {
    Timestamp,
    collection: fn,
    doc: fn,
    getDoc: fn,
    getDocs: fn,
    addDoc: fn,
    updateDoc: fn,
    deleteDoc: fn,
    query: fn,
    where: fn,
    orderBy: fn,
    limit: fn,
    increment: fn,
    serverTimestamp: fn,
    runTransaction: fn,
  };
});

describe('blog public visibility', () => {
  it('returns true for published posts', async () => {
    const { isBlogPostPubliclyVisible } = await import('@/lib/firestoreShared');

    expect(isBlogPostPubliclyVisible({ status: 'published' })).toBe(true);
  });

  it('returns true for scheduled posts at or before current time', async () => {
    const { isBlogPostPubliclyVisible } = await import('@/lib/firestoreShared');

    const now = Date.now();
    expect(isBlogPostPubliclyVisible({ status: 'scheduled', scheduledFor: now - 1 }, now)).toBe(true);
    expect(isBlogPostPubliclyVisible({ status: 'scheduled', scheduledFor: now }, now)).toBe(true);
  });

  it('returns false for future scheduled posts and non-public statuses', async () => {
    const { isBlogPostPubliclyVisible } = await import('@/lib/firestoreShared');

    const now = Date.now();
    expect(isBlogPostPubliclyVisible({ status: 'scheduled', scheduledFor: now + 60_000 }, now)).toBe(false);
    expect(isBlogPostPubliclyVisible({ status: 'draft' }, now)).toBe(false);
    expect(isBlogPostPubliclyVisible({ status: 'archived' }, now)).toBe(false);
  });
});
