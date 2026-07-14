import { describe, expect, it } from 'vitest';

function canRejectFromStatus(status: 'pending' | 'approved' | 'rejected'): boolean {
  return status === 'pending';
}

function revalidateNeeded(action: 'approve' | 'reject' | 'delete', changedCount: number): boolean {
  return changedCount > 0 && (action === 'approve' || action === 'delete');
}

describe('testimonial moderation rules', () => {
  it('only allows reject from pending status', () => {
    expect(canRejectFromStatus('pending')).toBe(true);
    expect(canRejectFromStatus('approved')).toBe(false);
    expect(canRejectFromStatus('rejected')).toBe(false);
  });

  it('requires homepage cache revalidation when approved testimonials change', () => {
    expect(revalidateNeeded('approve', 1)).toBe(true);
    expect(revalidateNeeded('approve', 0)).toBe(false);
  });

  it('requires homepage cache revalidation when approved testimonials may be removed', () => {
    expect(revalidateNeeded('delete', 2)).toBe(true);
    expect(revalidateNeeded('delete', 0)).toBe(false);
  });

  it('does not revalidate homepage cache for reject operations', () => {
    expect(revalidateNeeded('reject', 1)).toBe(false);
  });
});
