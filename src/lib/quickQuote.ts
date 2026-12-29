/**
 * Ballpark estimate for the home page tool, from the listed per-square-foot rate.
 * Uses only the per-square-foot rate the admin set on each product. No rate means no number.
 */
export interface QuoteStone {
  slug: string;
  name: string;
  materialLabel: string;
  pricePerSqFt: number | null;
}

/** A usual allowance for offcuts and seams, so the ballpark isn't low. */
export const WASTE_ALLOWANCE = 0.15;

export const MAX_SQFT = 2000;

export function cleanSqFt(value: unknown): number | null {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n) || n <= 0 || n > MAX_SQFT) return null;
  return Math.round(n * 10) / 10;
}

/** Square feet from inches, as people measure counters. */
export function sqFtFromInches(lengthIn: number, depthIn: number): number {
  if (!(lengthIn > 0) || !(depthIn > 0)) return 0;
  return Math.round(((lengthIn * depthIn) / 144) * 10) / 10;
}

export function estimateRange(sqft: number, rate: number | null | undefined): { low: number; high: number } | null {
  if (!rate || !(rate > 0) || !(sqft > 0)) return null;
  const low = Math.round(sqft * rate);
  const high = Math.round(sqft * (1 + WASTE_ALLOWANCE) * rate);
  return { low, high };
}

export const formatTTD = (n: number) => `TT$${n.toLocaleString('en-TT', { maximumFractionDigits: 0 })}`;
