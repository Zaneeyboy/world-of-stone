import { FieldValue } from 'firebase-admin/firestore';
import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebaseAdmin';
import { isEmail, isTrapped, text, tooMany } from '@/lib/publicInput';

export async function POST(request: NextRequest) {
  if (tooMany(request, 'leads', 6, 600_000)) return NextResponse.json({ error: 'Please wait a few minutes and try again.' }, { status: 429 });

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (isTrapped(body)) return NextResponse.json({ ok: true });
  const clientName = text(body?.name, 120);
  const clientPhone = text(body?.phone, 40);
  const email = text(body?.email, 200);
  const message = text(body?.message, 4000);
  if (!clientName || !clientPhone || !message) return NextResponse.json({ error: 'Please add your name, phone number and message.' }, { status: 400 });

  await adminDb.collection('leads').add({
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
  });
  return NextResponse.json({ ok: true });
}
