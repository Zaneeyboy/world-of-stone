import { timingSafeEqual } from 'node:crypto';
import type { NextRequest } from 'next/server';

function sameSecret(given: string, secret: string): boolean {
  const a = Buffer.from(given);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** True when the request carries CRON_SECRET, as Vercel's scheduled jobs do. */
export function isAuthorizedCronRequest(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const headerSecret = request.headers.get('x-cron-secret');
  if (headerSecret && sameSecret(headerSecret, secret)) return true;
  const authHeader = request.headers.get('authorization');
  if (!authHeader) return false;
  const [scheme, token] = authHeader.split(' ');
  return scheme?.toLowerCase() === 'bearer' && Boolean(token) && sameSecret(token, secret);
}
