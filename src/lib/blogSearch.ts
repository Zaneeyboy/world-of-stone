import type { BlogPost } from '@/types';

/** What a blog list card needs. The article body stays on the article page. */
export type BlogCard = Pick<BlogPost, 'id' | 'slug' | 'title' | 'excerpt' | 'category' | 'featured' | 'featuredImage' | 'featuredImageAlt'>;

export interface BlogPage {
  items: BlogCard[];
  query: string;
  page: number;
  pageSize: number;
  total: number;
  pageCount: number;
  hasMore: boolean;
}

export const BLOG_PAGE_SIZE = 5;

function tokenize(value: string): string[] {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .map((part) => part.trim())
    .filter((part) => part.length > 1);
}

export function scoreMatch(post: BlogPost, query: string): number {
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

/** Posts that match the search, best first. With no search, the order is unchanged (newest first). */
export function rankPosts(posts: BlogPost[], query: string): BlogPost[] {
  const q = query.trim();
  if (!q) return posts;
  return posts
    .map((post) => ({ post, score: scoreMatch(post, q) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || (b.post.publishedAt ?? b.post.createdAt) - (a.post.publishedAt ?? a.post.createdAt))
    .map((item) => item.post);
}

export const toBlogCard = ({ id, slug, title, excerpt, category, featured, featuredImage, featuredImageAlt }: BlogPost): BlogCard => ({ id, slug, title, excerpt, category, featured, featuredImage, featuredImageAlt });

/** Reads a page number from a URL, falling back to 1 for anything odd. */
export function parsePage(value: string | null | undefined): number {
  const n = Number.parseInt(value ?? '', 10);
  return Number.isFinite(n) && n >= 1 && n <= 10_000 ? n : 1;
}

/** One page of the blog list. A page past the end shows the last page. */
export function searchBlog(posts: BlogPost[], query: string, page: number, pageSize = BLOG_PAGE_SIZE): BlogPage {
  const q = query.trim().slice(0, 100);
  const ranked = rankPosts(posts, q);
  const total = ranked.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(Math.max(1, page), pageCount);
  const start = (current - 1) * pageSize;
  return {
    items: ranked.slice(start, start + pageSize).map(toBlogCard),
    query: q,
    page: current,
    pageSize,
    total,
    pageCount,
    hasMore: current < pageCount,
  };
}
