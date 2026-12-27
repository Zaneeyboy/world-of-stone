import type { NextRequest } from 'next/server';

/** True when the request carries CRON_SECRET, as Vercel's scheduled jobs do. */
export function isAuthorizedCronRequest(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  if (request.headers.get('x-cron-secret') === secret) return true;
  const authHeader = request.headers.get('authorization');
  if (!authHeader) return false;
  const [scheme, token] = authHeader.split(' ');
  return scheme?.toLowerCase() === 'bearer' && token === secret;
}
