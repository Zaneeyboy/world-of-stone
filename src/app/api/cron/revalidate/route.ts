import { NextRequest, NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import { Timestamp } from 'firebase-admin/firestore';
import { adminDb } from '@/lib/firebaseAdmin';
import { logServerEvent } from '@/lib/serverObservability';

export const runtime = 'nodejs';

async function publishDueScheduledPosts(nowMs: number): Promise<number> {
  const dueTimestamp = Timestamp.fromMillis(nowMs);
  const snap = await adminDb.collection('blog_posts').where('status', '==', 'scheduled').where('scheduledFor', '<=', dueTimestamp).get();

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

function isAuthorizedCronRequest(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return false;
  }

  const headerSecret = request.headers.get('x-cron-secret');
  if (headerSecret === secret) return true;

  const authHeader = request.headers.get('authorization') ?? request.headers.get('Authorization');
  if (!authHeader) return false;
  const [scheme, token] = authHeader.split(' ');
  return scheme?.toLowerCase() === 'bearer' && token === secret;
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
