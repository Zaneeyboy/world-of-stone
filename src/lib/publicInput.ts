import 'server-only';
import type { NextRequest } from 'next/server';

const hits = new Map<string, number[]>();

/** A light brake on repeat submissions, kept in memory on each server. */
export function tooMany(request: NextRequest, name: string, max: number, windowMs: number): boolean {
  const key = `${name}:${request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown'}`;
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => t > now - windowMs);
  if (recent.length < max) recent.push(now);
  else return true;
  if (hits.size > 5000) hits.clear();
  hits.set(key, recent);
  return false;
}

export const text = (value: unknown, max: number): string => (typeof value === 'string' ? value.trim().slice(0, max) : '');
export const isEmail = (value: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

/** True when the hidden spam-trap field came back filled in. Such submissions are dropped quietly. */
export function isTrapped(body: Record<string, unknown> | null | undefined): boolean {
  const v = body?.wos_leave_blank ?? body?.company_website;
  return typeof v === 'string' && v.trim().length > 0;
}
