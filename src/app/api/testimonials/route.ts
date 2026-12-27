import { FieldValue } from 'firebase-admin/firestore';
import { NextRequest, NextResponse } from 'next/server';
import { BOT_BLOCKED_MESSAGE, isLikelyBot } from '@/lib/botCheck';
import { adminDb } from '@/lib/firebaseAdmin';
import { isEmail, text, tooMany } from '@/lib/publicInput';

const DAY_MS = 86_400_000;

export async function POST(request: NextRequest) {
  if (await isLikelyBot('/api/testimonials')) return NextResponse.json({ error: BOT_BLOCKED_MESSAGE }, { status: 403 });
  if (tooMany(request, 'testimonials', 4, DAY_MS)) return NextResponse.json({ error: 'You have reached the limit for today. Please try again tomorrow.' }, { status: 429 });

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const clientName = text(body?.clientName, 120);
  const clientEmail = text(body?.clientEmail, 200).toLowerCase();
  const testimonialText = text(body?.testimonialText, 3000);
  const rating = Math.round(Number(body?.rating));
  if (!clientName || !isEmail(clientEmail) || !testimonialText || !(rating >= 1 && rating <= 5)) {
    return NextResponse.json({ error: 'Please add your name, a valid email, a rating and your testimonial.' }, { status: 400 });
  }

  const earlier = await adminDb.collection('testimonials').where('clientEmail', '==', clientEmail).limit(20).get();
  const today = earlier.docs.filter((d) => (d.createTime?.toMillis() ?? 0) > Date.now() - DAY_MS);
  if (today.length >= 2) return NextResponse.json({ error: 'You have reached the limit for today. Please try again tomorrow.' }, { status: 429 });

  // Only pictures from our own Cloudflare account are kept.
  const ours = `https://imagedelivery.net/${process.env.NEXT_PUBLIC_CLOUDFLARE_ACCOUNT_HASH}/`;
  const proofImages = (Array.isArray(body?.proofImages) ? body.proofImages : []).filter((u): u is string => typeof u === 'string' && u.startsWith(ours)).slice(0, 3);
  const optional = Object.fromEntries(
    (['clientCompany', 'linkedProjectId', 'linkedJobId', 'projectTitle', 'invitationToken'] as const).map((k) => [k, text(body?.[k], 200)] as const).filter(([, v]) => v),
  );

  await adminDb.collection('testimonials').add({
    ...optional,
    clientName,
    clientEmail,
    testimonialText,
    rating,
    ...(proofImages.length ? { proofImages } : {}),
    source: 'website',
    // Always waits for approval, whatever the browser sends.
    status: 'pending',
    createdAt: FieldValue.serverTimestamp(),
  });
  return NextResponse.json({ ok: true });
}
