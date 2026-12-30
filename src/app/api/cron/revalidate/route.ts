import { NextRequest, NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { adminDb } from '@/lib/firebaseAdmin';
import { logServerEvent } from '@/lib/serverObservability';
import { isAuthorizedCronRequest } from '@/lib/cronAuth';

export const runtime = 'nodejs';

async function publishDueScheduledPosts(nowMs: number): Promise<number> {
  // The admin blog page saves scheduledFor as epoch milliseconds (a number), so
  // compare against a number: Firestore never matches a number against a Timestamp.
  // This query needs the blog_posts (status, scheduledFor) index in firestore.indexes.json.
  const snap = await adminDb.collection('blog_posts').where('status', '==', 'scheduled').where('scheduledFor', '<=', nowMs).get();

  if (snap.empty) return 0;

  const batch = adminDb.batch();
  snap.docs.forEach((docSnap) => {
    batch.update(docSnap.ref, {
      status: 'published',
      publishedAt: nowMs,
      updatedAt: nowMs,
    });
  });
  await batch.commit();
  return snap.size;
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
