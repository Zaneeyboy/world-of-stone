import { describe, expect, it } from 'vitest';
import { digestWindowStartTT, endOfTodayTT, followUpIsOverdue, followUpsDue, startOfTodayTT } from './followUps';

// 2026-12-27 10:00 in Trinidad = 14:00 UTC
const now = Date.UTC(2026, 11, 27, 14, 0, 0);

describe('Trinidad day bounds', () => {
  it('starts at 04:00 UTC and ends just before 04:00 UTC next day', () => {
    expect(startOfTodayTT(now)).toBe(Date.UTC(2026, 11, 27, 4));
    expect(endOfTodayTT(now)).toBe(Date.UTC(2026, 11, 28, 3, 59, 59, 999));
  });
  it('treats 11pm Trinidad as the same day', () => {
    const late = Date.UTC(2026, 11, 28, 3, 0); // 11pm on the 27th in Trinidad
    expect(startOfTodayTT(late)).toBe(Date.UTC(2026, 11, 27, 4));
  });
  it('puts a 7 PM lead in the next evening digest, and only that one', () => {
    const afternoonLead = Date.UTC(2026, 11, 27, 21, 0, 0); // 5 PM on the 27th in Trinidad
    const eveningLead = Date.UTC(2026, 11, 27, 23, 0, 0); // 7 PM on the 27th in Trinidad
    const sundayDigest = Date.UTC(2026, 11, 27, 22, 0, 0); // 6 PM on the 27th
    const mondayDigest = Date.UTC(2026, 11, 28, 22, 0, 0); // 6 PM on the 28th
    const tuesdayDigest = Date.UTC(2026, 11, 29, 22, 0, 0); // 6 PM on the 29th
    expect(afternoonLead >= digestWindowStartTT(sundayDigest)).toBe(true);
    expect(afternoonLead >= digestWindowStartTT(mondayDigest)).toBe(false);
    expect(eveningLead >= digestWindowStartTT(mondayDigest)).toBe(true);
    expect(eveningLead >= digestWindowStartTT(tuesdayDigest)).toBe(false);
  });
});

describe('followUpsDue', () => {
  const leads = [
    { id: 'tomorrow', status: 'new' as const, nextActionDate: Date.UTC(2026, 11, 28, 13) },
    { id: 'today', status: 'contacted' as const, nextActionDate: Date.UTC(2026, 11, 27, 13) },
    { id: 'old', status: 'new' as const, nextActionDate: Date.UTC(2026, 11, 20, 13) },
    { id: 'won', status: 'won' as const, nextActionDate: Date.UTC(2026, 11, 20, 13) },
    { id: 'none', status: 'new' as const },
  ];
  it('keeps open leads due today or earlier, oldest first', () => {
    expect(followUpsDue(leads, now).map((l) => l.id)).toEqual(['old', 'today']);
  });
  it('marks only earlier days as overdue', () => {
    expect(followUpIsOverdue(leads[1], now)).toBe(false);
    expect(followUpIsOverdue(leads[2], now)).toBe(true);
  });
});
