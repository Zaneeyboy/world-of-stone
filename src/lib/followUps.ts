import type { Lead } from '@/types';

const TT_OFFSET_MS = 4 * 3_600_000; // Trinidad is UTC-4 all year (no daylight saving).

/** End of the given day in Trinidad time, as a timestamp. */
export function endOfTodayTT(now = Date.now()): number {
  const d = new Date(now - TT_OFFSET_MS);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 23, 59, 59, 999) + TT_OFFSET_MS;
}

/** Start of the given day in Trinidad time, as a timestamp. */
export function startOfTodayTT(now = Date.now()): number {
  const d = new Date(now - TT_OFFSET_MS);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) + TT_OFFSET_MS;
}

/**
 * Start of the lead-digest window. The summary runs at 6 PM Trinidad time, so a lead
 * that arrives at 7 PM belongs in the next evening's list, not in no list at all.
 */
export function digestWindowStartTT(now = Date.now()): number {
  return startOfTodayTT(now) - 6 * 3_600_000;
}

export function leadIsOpen(lead: Pick<Lead, 'status'>): boolean {
  return lead.status !== 'won' && lead.status !== 'lost';
}

export function followUpIsDue(lead: Pick<Lead, 'status' | 'nextActionDate'>, now = Date.now()): boolean {
  return Boolean(lead.nextActionDate && lead.nextActionDate <= endOfTodayTT(now) && leadIsOpen(lead));
}

export function followUpIsOverdue(lead: Pick<Lead, 'status' | 'nextActionDate'>, now = Date.now()): boolean {
  return Boolean(lead.nextActionDate && lead.nextActionDate < startOfTodayTT(now) && leadIsOpen(lead));
}

/** Open leads whose follow-up date is today or earlier, oldest first. */
export function followUpsDue<T extends Pick<Lead, 'status' | 'nextActionDate'>>(leads: T[], now = Date.now()): T[] {
  return leads.filter((l) => followUpIsDue(l, now)).sort((a, b) => (a.nextActionDate ?? 0) - (b.nextActionDate ?? 0));
}
