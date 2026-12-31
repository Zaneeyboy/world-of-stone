import { NextRequest, NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { adminDb } from '@/lib/firebaseAdmin';
import { logServerEvent } from '@/lib/serverObservability';
import { isAuthorizedCronRequest } from '@/lib/cronAuth';
import { isScheduledPostDue } from '@/lib/scheduledPosts';

export const runtime = 'nodejs';

async function publishDueScheduledPosts(nowMs: number): Promise<number> {
  // Filter on status only and check the time here, so the query needs no
  // composite Firestore index (there are only ever a handful of scheduled posts).
  const snap = await adminDb.collection('blog_posts').where('status', '==', 'scheduled').get();
  const due = snap.docs.filter((docSnap) => isScheduledPostDue(docSnap.get('scheduledFor'), nowMs));

  if (due.length === 0) return 0;

  const batch = adminDb.batch();
  due.forEach((docSnap) => {
    batch.update(docSnap.ref, {
      status: 'published',
      publishedAt: nowMs,
      updatedAt: nowMs,
    });
  });
  await batch.commit();
  return due.length;
}

export async function GET(request: NextRequest) {
  if (!isAuthorizedCronRequest(request)) {
    return NextResponse.json({ ok: false, error: 'Unauthorized cron request' }, { status: 401 });
  }

  try {
    const nowMs = Date.now();
    const publishedCount = await publishDueScheduledPosts(nowMs);

    if (publishedCount) revalidateTag('blog', { expire: 0 });

    logServerEvent({
      event: 'cron.revalidate.success',
      details: {
        publishedCount,
      },
    });

    return NextResponse.json({
      ok: true,
      publishedCount,
    });
  } catch (error) {
    logServerEvent({
      event: 'cron.revalidate.error',
      level: 'error',
      details: {
        error: error instanceof Error ? error.message : 'Unknown error',
      },
    });

    return NextResponse.json({ ok: false, error: 'Cron revalidation failed' }, { status: 500 });
  }
}
