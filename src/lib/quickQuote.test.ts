import { describe, expect, it } from 'vitest';
import { cleanSqFt, estimateRange, sqFtFromInches } from './quickQuote';

describe('quick quote', () => {
  it('gives no number without an admin rate', () => {
    expect(estimateRange(40, null)).toBeNull();
    expect(estimateRange(40, 0)).toBeNull();
  });
  it('adds the offcut allowance to the top of the range', () => {
    expect(estimateRange(40, 100)).toEqual({ low: 4000, high: 4600 });
  });
  it('turns inches into square feet', () => {
    expect(sqFtFromInches(120, 25.5)).toBe(21.3);
    expect(sqFtFromInches(0, 25)).toBe(0);
  });
  it('rejects silly areas', () => {
    expect(cleanSqFt('abc')).toBeNull();
    expect(cleanSqFt(-3)).toBeNull();
    expect(cleanSqFt(5000)).toBeNull();
    expect(cleanSqFt('42.26')).toBe(42.3);
  });
});
