import { NextRequest, NextResponse } from 'next/server';
import { getBlogPosts } from '@/lib/firestore';
import type { BlogPost } from '@/types';

export const runtime = 'nodejs';

function normalizePost(id: string, data: Record<string, unknown>): BlogPost {
  const toMs = (value: unknown): number | undefined => {
    if (typeof value === 'number') return value;
    if (value && typeof value === 'object' && 'toMillis' in value && typeof (value as { toMillis?: unknown }).toMillis === 'function') {
      return (value as { toMillis: () => number }).toMillis();
    }
    return undefined;
  };

  return {
    id,
    title: (data.title as string) ?? 'Untitled Post',
    slug: (data.slug as string) ?? id,
    excerpt: (data.excerpt as string) ?? '',
    body: (data.body as string) ?? '',
    status: (data.status as BlogPost['status']) ?? 'draft',
    featured: Boolean(data.featured),
    category: (data.category as BlogPost['category']) ?? 'other',
    tags: (data.tags as string[]) ?? [],
    keywords: (data.keywords as string[]) ?? [],
    featuredImage: (data.featuredImage as string) ?? '',
    featuredImageAlt: (data.featuredImageAlt as string) ?? '',
    socialImage: (data.socialImage as string) ?? '',
    socialImageAlt: (data.socialImageAlt as string) ?? '',
    socialTitle: (data.socialTitle as string) ?? '',
    socialDescription: (data.socialDescription as string) ?? '',
    metaDescription: (data.metaDescription as string) ?? '',
    authorName: (data.authorName as string) ?? 'World of Stone',
    publishedAt: toMs(data.publishedAt),
    scheduledFor: toMs(data.scheduledFor),
    archivedAt: toMs(data.archivedAt),
    rankOrder: data.rankOrder as number | undefined,
    viewCount: (data.viewCount as number) ?? 0,
    clickCount: (data.clickCount as number) ?? 0,
    createdAt: toMs(data.createdAt) ?? Date.now(),
    updatedAt: toMs(data.updatedAt) ?? Date.now(),
  };
}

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

    const getPublishedPool = async (): Promise<BlogPost[]> => {
      try {
        const { adminDb } = await import('@/lib/firebaseAdmin');
        const snap = await adminDb.collection('blog_posts').where('status', '==', 'published').orderBy('createdAt', 'desc').limit(250).get();
        return snap.docs.map((doc) => normalizePost(doc.id, doc.data()));
      } catch {
        // Local/dev fallback when Firebase Admin env vars are not configured.
        return getBlogPosts('published', 250);
      }
    };

    if (q) {
      const all = await getPublishedPool();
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

    const all = await getPublishedPool();
    const start = (page - 1) * pageSize;
    const items = all.slice(start, start + pageSize);
    const hasMore = start + pageSize < all.length;

    return NextResponse.json({ items, page, pageSize, hasMore });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Failed to load blog results' }, { status: 500 });
  }
}
