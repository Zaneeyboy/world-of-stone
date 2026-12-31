/**
 * Whether a scheduled blog post is due to go live.
 *
 * The admin blog page saves scheduledFor as epoch milliseconds, but older
 * posts or manual edits may hold a Firestore Timestamp, so accept either.
 */
export function isScheduledPostDue(scheduledFor: unknown, nowMs: number): boolean {
  let ms: number | null = null;
  if (typeof scheduledFor === 'number') ms = scheduledFor;
  else if (scheduledFor && typeof scheduledFor === 'object' && 'toMillis' in scheduledFor && typeof (scheduledFor as { toMillis: unknown }).toMillis === 'function') {
    ms = (scheduledFor as { toMillis: () => number }).toMillis();
  }
  return ms !== null && Number.isFinite(ms) && ms <= nowMs;
}
