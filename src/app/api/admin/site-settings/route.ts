import { NextRequest, NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { FieldValue } from 'firebase-admin/firestore';
import { adminDb } from '@/lib/firebaseAdmin';
import { verifyAdminRequest } from '@/lib/serverAdminAuth';
import { cleanSettings, EMPTY_SETTINGS } from '@/lib/siteSettings';

const doc = () => adminDb.collection('site_settings').doc('public');

export async function GET(request: NextRequest) {
  const auth = await verifyAdminRequest(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const snap = await doc().get();
  return NextResponse.json(snap.exists ? cleanSettings(snap.data()) : EMPTY_SETTINGS);
}

export async function POST(request: NextRequest) {
  const auth = await verifyAdminRequest(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const body = await request.json().catch(() => null);
  const raw = (body ?? {}) as Record<string, unknown>;
  if (!Array.isArray(raw.faq)) return NextResponse.json({ error: 'The Help questions did not arrive. Reload the page and try again.' }, { status: 400 });
  const settings = cleanSettings(body);
  if (typeof raw.googleReviewUrl === 'string' && raw.googleReviewUrl.trim() && !settings.googleReviewUrl) {
    return NextResponse.json({ error: 'That doesn’t look like a Google review link. Copy the “Ask for reviews” link from Google Business Profile.' }, { status: 400 });
  }
  await doc().set({ ...settings, updatedAt: FieldValue.serverTimestamp(), updatedBy: auth.uid ?? null });
  revalidateTag('settings', { expire: 0 });
  return NextResponse.json(settings);
}
