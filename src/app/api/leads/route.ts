import { FieldValue } from 'firebase-admin/firestore';
import { after, NextRequest, NextResponse } from 'next/server';
import { BOT_BLOCKED_MESSAGE, isLikelyBot } from '@/lib/botCheck';
import { adminDb } from '@/lib/firebaseAdmin';
import { sendNewLeadAlert } from '@/lib/leadAlertServer';
import { isEmail, isTrapped, text, tooMany } from '@/lib/publicInput';

export async function POST(request: NextRequest) {
  if (await isLikelyBot('/api/leads')) return NextResponse.json({ error: BOT_BLOCKED_MESSAGE }, { status: 403 });
  if (tooMany(request, 'leads', 6, 600_000)) return NextResponse.json({ error: 'Please wait a few minutes and try again.' }, { status: 429 });

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (isTrapped(body)) return NextResponse.json({ ok: true });
  const clientName = text(body?.name, 120);
  const clientPhone = text(body?.phone, 40);
  const email = text(body?.email, 200);
  const message = text(body?.message, 4000);
  if (!clientName || !clientPhone || !message) return NextResponse.json({ error: 'Please add your name, phone number and message.' }, { status: 400 });

  const lead = {
    clientName,
    clientPhone,
    ...(isEmail(email) ? { clientEmail: email } : {}),
    productIds: [],
    materialTypes: [],
    categories: [],
    source: 'contact-form',
    status: 'new',
    notes: `Subject: ${text(body?.subject, 120) || 'General Inquiry'}\n\n${message}`,
    tags: [],
    createdAt: FieldValue.serverTimestamp(),
  };
  const ref = await adminDb.collection('leads').add(lead);
  // The lead is saved; the email goes out after the reply and can never undo the save.
  after(() => sendNewLeadAlert({ ...lead, id: ref.id, createdAt: Date.now() }));
  return NextResponse.json({ ok: true });
}
