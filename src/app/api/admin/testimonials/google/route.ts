import { FieldValue } from 'firebase-admin/firestore';
import { revalidateTag } from 'next/cache';
import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebaseAdmin';
import { cleanReviewInput } from '@/lib/reviews';
import { verifyAdminRequest } from '@/lib/serverAdminAuth';

export const runtime = 'nodejs';

/** Adds a review the admin copied from Google. It is real customer text, so it goes straight to approved. */
export async function POST(request: NextRequest) {
  const auth = await verifyAdminRequest(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const review = cleanReviewInput(await request.json().catch(() => null));
  if (typeof review === 'string') return NextResponse.json({ error: review }, { status: 400 });

  const ref = await adminDb.collection('testimonials').add({
    clientName: review.clientName,
    rating: review.rating,
    testimonialText: review.testimonialText,
    ...(review.reviewDate ? { reviewDate: review.reviewDate } : {}),
    ...(review.reviewUrl ? { reviewUrl: review.reviewUrl } : {}),
    source: 'google',
    status: 'approved',
    hidden: false,
    createdAt: FieldValue.serverTimestamp(),
    approvedAt: FieldValue.serverTimestamp(),
    approvedBy: auth.uid ?? null,
  });
  revalidateTag('testimonials', { expire: 0 });
  return NextResponse.json({ ok: true, id: ref.id });
}

/** Shows or hides an approved testimonial, or sets where it sits in the list. */
export async function PATCH(request: NextRequest) {
  const auth = await verifyAdminRequest(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });
  const body = ((await request.json().catch(() => null)) ?? {}) as Record<string, unknown>;
  const id = typeof body.id === 'string' ? body.id.trim() : '';
  if (!id || id.includes('/')) return NextResponse.json({ error: 'Missing testimonial.' }, { status: 400 });

  const update: Record<string, unknown> = {};
  if (typeof body.hidden === 'boolean') update.hidden = body.hidden;
  if (body.displayOrder === null) update.displayOrder = FieldValue.delete();
  else if (Number.isInteger(body.displayOrder) && (body.displayOrder as number) >= 0 && (body.displayOrder as number) <= 999) update.displayOrder = body.displayOrder;
  if (Object.keys(update).length === 0) return NextResponse.json({ error: 'Nothing to change.' }, { status: 400 });

  const ref = adminDb.collection('testimonials').doc(id);
  if (!(await ref.get()).exists) return NextResponse.json({ error: 'That testimonial no longer exists.' }, { status: 404 });
  await ref.update(update);
  revalidateTag('testimonials', { expire: 0 });
  return NextResponse.json({ ok: true });
}
