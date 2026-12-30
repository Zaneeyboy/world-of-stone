import { NextRequest, NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { adminDb } from '@/lib/firebaseAdmin';
import { verifyAdminRequest } from '@/lib/serverAdminAuth';
import { logServerEvent } from '@/lib/serverObservability';

export const runtime = 'nodejs';

type ModerationAction = 'approve' | 'reject' | 'delete';

interface ModerationRequestBody {
  action?: ModerationAction;
  ids?: string[];
}

interface ModerationResult {
  changedCount: number;
  skippedCount: number;
}

function isValidAction(value: string | undefined): value is ModerationAction {
  return value === 'approve' || value === 'reject' || value === 'delete';
}

function sanitizeIds(ids: unknown): string[] {
  if (!Array.isArray(ids)) return [];
  const unique = new Set<string>();
  for (const id of ids) {
    if (typeof id !== 'string') continue;
    const trimmed = id.trim();
    if (!trimmed) continue;
    unique.add(trimmed);
  }
  return [...unique];
}

async function moderate(action: ModerationAction, ids: string[]): Promise<ModerationResult> {
  let changedCount = 0;
  let skippedCount = 0;

  for (const id of ids) {
    const ref = adminDb.collection('testimonials').doc(id);
    const snap = await ref.get();
    if (!snap.exists) {
      skippedCount += 1;
      continue;
    }

    const data = snap.data() as { status?: string } | undefined;
    const currentStatus = data?.status;

    if (action === 'approve') {
      if (currentStatus === 'approved') {
        skippedCount += 1;
        continue;
      }
      await ref.update({ status: 'approved', approvedAt: Date.now() });
      changedCount += 1;
      continue;
    }

    if (action === 'reject') {
      // Business rule: approved testimonials cannot be rejected.
      if (currentStatus === 'approved') {
        skippedCount += 1;
        continue;
      }
      if (currentStatus === 'rejected') {
        skippedCount += 1;
        continue;
      }
      await ref.update({ status: 'rejected' });
      changedCount += 1;
      continue;
    }

    if (action === 'delete') {
      await ref.delete();
      changedCount += 1;
    }
  }

  return { changedCount, skippedCount };
}

export async function POST(request: NextRequest) {
  const auth = await verifyAdminRequest(request);
  if (!auth.ok) {
    return NextResponse.json({ ok: false, error: auth.error }, { status: auth.status });
  }

  let parsed: ModerationRequestBody;
  try {
    parsed = (await request.json()) as ModerationRequestBody;
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON body' }, { status: 400 });
  }

  if (!isValidAction(parsed.action)) {
    return NextResponse.json({ ok: false, error: 'Invalid moderation action' }, { status: 400 });
  }

  const ids = sanitizeIds(parsed.ids);
  if (ids.length === 0) {
    return NextResponse.json({ ok: false, error: 'At least one testimonial id is required' }, { status: 400 });
  }

  if (ids.length > 200) {
    return NextResponse.json({ ok: false, error: 'Too many ids in one request (max 200)' }, { status: 400 });
  }

  try {
    const result = await moderate(parsed.action, ids);

    await adminDb.collection('admin_audit_logs').add({
      actorUid: auth.uid,
      actorEmail: auth.email ?? null,
      eventType: 'testimonial_moderation',
      action: parsed.action,
      testimonialIds: ids,
      requestedCount: ids.length,
      changedCount: result.changedCount,
      skippedCount: result.skippedCount,
      createdAt: Date.now(),
    });

    if ((parsed.action === 'approve' || parsed.action === 'delete') && result.changedCount > 0) {
      revalidateTag('testimonials', { expire: 0 });
    }

    // Audit + operational signal.
    logServerEvent({
      event: 'admin.testimonial.moderation',
      actorUid: auth.uid,
      actorEmail: auth.email,
      details: {
        action: parsed.action,
        requestedCount: ids.length,
        changedCount: result.changedCount,
        skippedCount: result.skippedCount,
      },
    });

    if (result.changedCount === 0) {
      logServerEvent({
        event: 'admin.testimonial.moderation.no_changes',
        level: 'warn',
        actorUid: auth.uid,
        actorEmail: auth.email,
        details: {
          action: parsed.action,
          requestedCount: ids.length,
          skippedCount: result.skippedCount,
        },
      });
    }

    return NextResponse.json({
      ok: true,
      changedCount: result.changedCount,
      skippedCount: result.skippedCount,
      message: result.changedCount > 0 ? 'Moderation completed' : 'No records changed',
    });
  } catch (error) {
    logServerEvent({
      event: 'admin.testimonial.moderation.error',
      level: 'error',
      actorUid: auth.uid,
      actorEmail: auth.email,
      details: {
        action: parsed.action,
        requestedCount: ids.length,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
    });

    return NextResponse.json({ ok: false, error: 'Failed to moderate testimonials' }, { status: 500 });
  }
}
