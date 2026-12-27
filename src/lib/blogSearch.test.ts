import { describe, expect, it } from 'vitest';
import { BLOG_PAGE_SIZE, parsePage, searchBlog } from './blogSearch';
import type { BlogPost } from '@/types';

const post = (n: number, extra: Partial<BlogPost> = {}): BlogPost =>
  ({
    id: `p${n}`,
    slug: `post-${n}`,
    title: `Post ${n}`,
    excerpt: 'About stone',
    body: 'A long article body that list pages should never ship.',
    category: 'guides',
    featured: false,
    featuredImage: '',
    featuredImageAlt: '',
    tags: [],
    keywords: [],
    createdAt: 1_000 - n,
    publishedAt: 1_000 - n,
    ...extra,
  }) as unknown as BlogPost;

const posts = Array.from({ length: 12 }, (_, i) => post(i + 1));

describe('searchBlog', () => {
  it('splits posts into pages and counts them', () => {
    const first = searchBlog(posts, '', 1);
    expect(first.items.map((p) => p.id)).toEqual(['p1', 'p2', 'p3', 'p4', 'p5']);
    expect(first).toMatchObject({ page: 1, pageSize: BLOG_PAGE_SIZE, total: 12, pageCount: 3, hasMore: true });
    const last = searchBlog(posts, '', 3);
    expect(last.items.map((p) => p.id)).toEqual(['p11', 'p12']);
    expect(last.hasMore).toBe(false);
  });

  it('shows the last page when asked for one past the end', () => {
    expect(searchBlog(posts, '', 99).page).toBe(3);
  });

  it('leaves the article body out of list results', () => {
    expect(searchBlog(posts, '', 1).items[0]).not.toHaveProperty('body');
  });

  it('puts the best match first and counts only matches', () => {
    const list = [post(1), post(2, { title: 'Granite care guide' }), post(3, { tags: ['granite'] })];
    const result = searchBlog(list, 'granite', 1);
    expect(result.items.map((p) => p.id)).toEqual(['p2', 'p3']);
    expect(result.total).toBe(2);
    expect(result.query).toBe('granite');
  });

  it('returns an empty first page when nothing matches', () => {
    expect(searchBlog(posts, 'zzzz', 1)).toMatchObject({ items: [], total: 0, page: 1, pageCount: 1, hasMore: false });
  });
});

describe('parsePage', () => {
  it('falls back to page 1 for anything odd', () => {
    expect(parsePage('3')).toBe(3);
    expect(parsePage(undefined)).toBe(1);
    expect(parsePage('0')).toBe(1);
    expect(parsePage('-2')).toBe(1);
    expect(parsePage('abc')).toBe(1);
    expect(parsePage('99999999')).toBe(1);
  });
});
