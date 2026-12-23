import { NextRequest, NextResponse } from 'next/server';
import { getPublicPosts } from '@/lib/publicData';
import type { BlogPost } from '@/types';

export const runtime = 'nodejs';

function tokenize(value: string): string[] {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .map((part) => part.trim())
    .filter((part) => part.length > 1);
}

function scoreMatch(post: BlogPost, query: string): number {
  const q = query.trim().toLowerCase();
  if (!q) return 1;

  const tokens = tokenize(q);
  if (tokens.length === 0) return 1;

  const title = post.title.toLowerCase();
  const excerpt = post.excerpt.toLowerCase();
  const category = post.category.toLowerCase();
  const tags = (post.tags ?? []).join(' ').toLowerCase();
  const keywords = (post.keywords ?? []).join(' ').toLowerCase();
  const body = post.body.toLowerCase();

  let score = 0;
  if (title.includes(q)) score += 20;
  if (tags.includes(q) || keywords.includes(q)) score += 16;
  if (excerpt.includes(q)) score += 12;
  if (body.includes(q)) score += 6;

  for (const token of tokens) {
    if (title.includes(token)) score += 7;
    if (tags.includes(token)) score += 6;
    if (keywords.includes(token)) score += 5;
    if (category.includes(token)) score += 4;
    if (excerpt.includes(token)) score += 3;
    if (body.includes(token)) score += 1;
  }

  return score;
}

export async function GET(request: NextRequest) {
  try {
    const page = Math.max(1, Number(request.nextUrl.searchParams.get('page') ?? '1'));
    const pageSize = 5;
    const q = (request.nextUrl.searchParams.get('q') ?? '').trim();


    if (q) {
      const all = await getPublicPosts();
      const ranked = all
        .map((post) => ({ post, score: scoreMatch(post, q) }))
        .filter((entry) => entry.score > 0)
        .sort((a, b) => b.score - a.score || (b.post.publishedAt ?? b.post.createdAt) - (a.post.publishedAt ?? a.post.createdAt))
        .map((entry) => entry.post);

      const start = (page - 1) * pageSize;
      const items = ranked.slice(start, start + pageSize);
      const hasMore = start + pageSize < ranked.length;

      return NextResponse.json({ items, page, pageSize, hasMore, total: ranked.length });
    }

    const all = await getPublicPosts();
    const start = (page - 1) * pageSize;
    const items = all.slice(start, start + pageSize);
    const hasMore = start + pageSize < all.length;

    return NextResponse.json({ items, page, pageSize, hasMore });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Failed to load blog results' }, { status: 500 });
  }
}
