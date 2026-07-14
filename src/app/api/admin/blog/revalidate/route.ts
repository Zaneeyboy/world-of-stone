import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { verifyAdminRequest } from '@/lib/serverAdminAuth';

export const runtime = 'nodejs';

export async function POST(request: NextRequest) {
  const auth = await verifyAdminRequest(request);
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  revalidatePath('/blog', 'page');
  revalidateTag('blog', 'max');

  return NextResponse.json({
    ok: true,
    revalidatedPaths: ['/blog'],
    revalidatedTags: ['blog'],
  });
}
