import { FieldValue } from 'firebase-admin/firestore';
import { after, NextRequest, NextResponse } from 'next/server';
import { BOT_BLOCKED_MESSAGE, isLikelyBot } from '@/lib/botCheck';
import { adminDb } from '@/lib/firebaseAdmin';
import { getPublicProducts } from '@/lib/publicData';
import { sendNewLeadAlert } from '@/lib/leadAlertServer';
import { isEmail, isTrapped, text, tooMany } from '@/lib/publicInput';
import { cleanSqFt, estimateRange, formatTTD } from '@/lib/quickQuote';

const TIMES = ['morning', 'afternoon', 'any time'] as const;

/** A ballpark request or a free measure booking. Both land in Leads; the price is worked out here, never trusted from the page. */
export async function POST(request: NextRequest) {
  if (await isLikelyBot('/api/quick-quote')) return NextResponse.json({ error: BOT_BLOCKED_MESSAGE }, { status: 403 });
  if (tooMany(request, 'quick-quote', 6, 600_000)) return NextResponse.json({ error: 'Please wait a few minutes and try again.' }, { status: 429 });

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (isTrapped(body)) return NextResponse.json({ ok: true });
  const clientName = text(body?.name, 120);
  const clientPhone = text(body?.phone, 40);
  const email = text(body?.email, 200);
  const message = text(body?.message, 2000);
  const location = text(body?.location, 120);
  const wantsMeasure = body?.measure === true;
  const sqft = cleanSqFt(body?.sqft);
  const slug = text(body?.product, 160);
  const preferredDate = text(body?.preferredDate, 10);
  const preferredTime = TIMES.find((t) => t === body?.preferredTime) ?? 'any time';
  if (!clientName || !clientPhone) return NextResponse.json({ error: 'Please add your name and phone number.' }, { status: 400 });
  if (email && !isEmail(email)) return NextResponse.json({ error: 'Please check the email address.' }, { status: 400 });

  const product = slug ? (await getPublicProducts()).find((p) => (p.slug || p.id) === slug) : undefined;
  const range = product && sqft ? estimateRange(sqft, product.pricePerSqFt) : null;

  const date = /^\d{4}-\d{2}-\d{2}$/.test(preferredDate) ? new Date(`${preferredDate}T12:00:00-04:00`) : null;
  const visitDate = date && !Number.isNaN(date.getTime()) && date.getTime() > Date.now() - 86_400_000 ? date : null;

  const lines = [
    wantsMeasure ? 'Asked for a free measure visit.' : 'Asked for a ballpark price.',
    product ? `Stone: ${product.name}` : 'Stone: not picked yet',
    sqft ? `Area: about ${sqft} sq ft` : null,
    range ? `Ballpark shown: ${formatTTD(range.low)} to ${formatTTD(range.high)} (listed rate, including fabrication and installation)` : product && sqft ? 'No rate set for this stone, so no price was shown.' : null,
    wantsMeasure ? `Preferred visit: ${visitDate ? preferredDate : 'no day picked'}, ${preferredTime}` : null,
    location ? `Area / location: ${location}` : null,
    message ? `\n${message}` : null,
  ].filter(Boolean);

  const lead = {
    clientName,
    clientPhone,
    ...(isEmail(email) ? { clientEmail: email } : {}),
    productIds: product ? [product.id] : [],
    materialTypes: product ? [product.materialType] : [],
    categories: [],
    source: 'quote-form',
    status: 'new',
    notes: lines.join('\n'),
    tags: wantsMeasure ? ['free-measure'] : ['ballpark'],
    ...(wantsMeasure && visitDate ? { nextActionDate: visitDate.getTime() } : {}),
    createdAt: FieldValue.serverTimestamp(),
  };
  const ref = await adminDb.collection('leads').add(lead);
  // The lead is saved; the email goes out after the reply and can never undo the save.
  after(() => sendNewLeadAlert({ ...lead, id: ref.id, createdAt: Date.now() }));

  return NextResponse.json({ ok: true, range });
}
