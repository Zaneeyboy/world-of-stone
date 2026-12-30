import { FieldValue } from 'firebase-admin/firestore';
import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebaseAdmin';
import { text, tooMany } from '@/lib/publicInput';
import { EVENT_TYPES, type EventType } from '@/lib/track';

/** Which total on the record each event adds to. */
const COUNTER: Partial<Record<EventType, [collection: string, field: string]>> = {
  product_view: ['products', 'viewCount'],
  product_whatsapp_click: ['products', 'inquiryCount'],
  product_share: ['products', 'shareCount'],
  blog_view: ['blog_posts', 'viewCount'],
};

export async function POST(request: NextRequest) {
  const done = new NextResponse(null, { status: 204 });
  if (/bot|crawl|spider|preview|lighthouse/i.test(request.headers.get('user-agent') ?? '') || tooMany(request, 'track', 200, 600_000)) return done;

  const body = JSON.parse((await request.text()).slice(0, 4000) || '{}') as Record<string, unknown>;
  const type = body.type as EventType;
  const entityId = text(body.entityId, 200);
  if (!EVENT_TYPES.includes(type) || !entityId || entityId.includes('/')) return done;

  const metadata = Object.fromEntries(
    Object.entries((body.metadata as Record<string, unknown>) ?? {})
      .filter(([, v]) => ['string', 'number', 'boolean'].includes(typeof v))
      .slice(0, 8)
      .map(([k, v]) => [k.slice(0, 40), typeof v === 'string' ? v.slice(0, 200) : v]),
  );

  try {
    const counter = COUNTER[type];
    // update() fails for a record that doesn't exist, so made-up ids are never counted.
    if (counter) await adminDb.collection(counter[0]).doc(entityId).update({ [counter[1]]: FieldValue.increment(1) });
    await adminDb.collection('analytics_events').add({ type, entityId, date: new Date().toISOString().slice(0, 10), metadata, createdAt: FieldValue.serverTimestamp() });
  } catch {
    // Unknown record, or the database is away. The visitor doesn't need to know.
  }
  return done;
}
