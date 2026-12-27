import { NextRequest, NextResponse } from 'next/server';
import { revalidateTag } from 'next/cache';
import type { ContentTag } from '@/lib/publicData';
import { verifyAdminRequest } from '@/lib/serverAdminAuth';

const TAGS: ContentTag[] = ['products', 'projects', 'promotions', 'blog', 'testimonials', 'settings'];

export async function POST(request: NextRequest) {
  const auth = await verifyAdminRequest(request);
  if (!auth.ok) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { content } = (await request.json().catch(() => ({}))) as { content?: ContentTag };
  if (!content || !TAGS.includes(content)) return NextResponse.json({ error: 'Unknown content' }, { status: 400 });

  // Expire now, so the next visitor sees the change rather than the old copy.
  revalidateTag(content, { expire: 0 });
  return NextResponse.json({ ok: true, content });
}
