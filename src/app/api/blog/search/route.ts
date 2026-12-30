import { NextRequest, NextResponse } from 'next/server';
import { getPublicPosts } from '@/lib/publicData';
import { parsePage, searchBlog } from '@/lib/blogSearch';

export const runtime = 'nodejs';

export async function GET(request: NextRequest) {
  try {
    const page = parsePage(request.nextUrl.searchParams.get('page'));
    const q = request.nextUrl.searchParams.get('q') ?? '';
    const result = searchBlog(await getPublicPosts(), q, page);
    // Same answer for everyone: the CDN can serve repeats for 5 minutes, then refresh in the background.
    return NextResponse.json(result, { headers: { 'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=86400' } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Failed to load blog results' }, { status: 500 });
  }
}
