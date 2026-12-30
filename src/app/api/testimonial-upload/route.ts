import { NextRequest, NextResponse } from 'next/server';
import { BOT_BLOCKED_MESSAGE, isLikelyBot } from '@/lib/botCheck';

export const runtime = 'nodejs';

const ACCOUNT_ID = process.env.CLOUDFLARE_ACCOUNT_ID;
const API_TOKEN = process.env.CLOUDFLARE_API_TOKEN;

const WINDOW_MS = 1000 * 60 * 30;
const MAX_UPLOAD_URL_REQUESTS = 12;
const requestTracker = new Map<string, number[]>();

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for') ?? '';
  const first = forwarded.split(',')[0]?.trim();
  return first || 'unknown';
}

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const windowStart = now - WINDOW_MS;
  const entries = (requestTracker.get(ip) ?? []).filter((stamp) => stamp >= windowStart);
  if (entries.length >= MAX_UPLOAD_URL_REQUESTS) {
    requestTracker.set(ip, entries);
    return true;
  }
  entries.push(now);
  requestTracker.set(ip, entries);
  return false;
}

export async function POST(request: NextRequest) {
  if (await isLikelyBot('/api/testimonial-upload')) return NextResponse.json({ error: BOT_BLOCKED_MESSAGE }, { status: 403 });
  if (!ACCOUNT_ID || !API_TOKEN) {
    return NextResponse.json({ error: 'Upload service is not configured' }, { status: 500 });
  }

  const ip = getClientIp(request);
  if (isRateLimited(ip)) {
    return NextResponse.json({ error: 'Too many upload requests. Please try again later.' }, { status: 429 });
  }

  const url = `https://api.cloudflare.com/client/v4/accounts/${ACCOUNT_ID}/images/v2/direct_upload`;
  const body = new FormData();
  body.append('metadata', JSON.stringify({ folder: 'world-of-stone/testimonials' }));

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${API_TOKEN}`,
    },
    body,
  });

  if (!res.ok) {
    const text = await res.text();
    console.error('Cloudflare testimonial upload init error:', text);
    return NextResponse.json({ error: 'Failed to initialize testimonial upload' }, { status: 502 });
  }

  const json = (await res.json()) as { result: { id: string; uploadURL: string }; success: boolean };

  if (!json.success) {
    return NextResponse.json({ error: 'Upload provider returned an unsuccessful response' }, { status: 502 });
  }

  return NextResponse.json({ uploadURL: json.result.uploadURL, id: json.result.id });
}
