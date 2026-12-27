'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { BlogPage } from '@/lib/blogSearch';

interface BlogListSectionProps {
  /** The first page, rendered on the server so posts show without waiting for a fetch. */
  initialResult: BlogPage;
  searchSuggestions: string[];
}

function BlogCardSkeleton() {
  return (
    <div className='rounded-xl border border-border overflow-hidden bg-background animate-pulse'>
      <div className='h-44 bg-surface' />
      <div className='p-5 space-y-3'>
        <div className='h-3 w-24 bg-surface rounded' />
        <div className='h-6 w-full bg-surface rounded' />
        <div className='h-4 w-full bg-surface rounded' />
        <div className='h-4 w-3/4 bg-surface rounded' />
      </div>
    </div>
  );
}

const keyOf = (query: string, page: number) => `${page}:${query}`;

export default function BlogListSection({ initialResult, searchSuggestions }: BlogListSectionProps) {
  const [query, setQuery] = useState(initialResult.query);
  const [debouncedQuery, setDebouncedQuery] = useState(initialResult.query);
  const [page, setPage] = useState(initialResult.page);
  const [result, setResult] = useState<BlogPage>(initialResult);
  const [failedKey, setFailedKey] = useState('');

  const wantedKey = keyOf(debouncedQuery, page);
  const loading = wantedKey !== keyOf(result.query, result.page) && failedKey !== wantedKey;

  // Wait for typing to pause before searching, and start a new search on page 1.
  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed === debouncedQuery) return;
    const timer = setTimeout(() => {
      setDebouncedQuery(trimmed);
      setPage(1);
    }, 320);
    return () => clearTimeout(timer);
  }, [query, debouncedQuery]);

  // Fetch only when the reader asks for another page or search. The first page came with the HTML.
  useEffect(() => {
    if (!loading) return;
    let cancelled = false;
    const qs = new URLSearchParams();
    if (page > 1) qs.set('page', String(page));
    if (debouncedQuery) qs.set('q', debouncedQuery);
    fetch(`/api/blog/search?${qs.toString()}`)
      .then((res) => {
        if (!res.ok) throw new Error('Failed to fetch blog data');
        return res.json() as Promise<BlogPage>;
      })
      .then((data) => {
        if (cancelled) return;
        setResult(data);
        // Keep the address in step so a refresh or a shared link opens the same page.
        const shown = new URLSearchParams();
        if (data.page > 1) shown.set('page', String(data.page));
        if (data.query) shown.set('q', data.query);
        const search = shown.toString();
        window.history.replaceState(window.history.state, '', search ? `/blog?${search}` : '/blog');
      })
      .catch(() => {
        if (!cancelled) setFailedKey(wantedKey);
      });
    return () => {
      cancelled = true;
    };
  }, [loading, page, debouncedQuery, wantedKey]);

  const goTo = (next: number) => {
    setPage(next);
    document.getElementById('blog-results')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const featured = result.items[0] ?? null;
  const featuredRail = useMemo(() => {
    const byFeatured = result.items.filter((post) => post.featured).slice(0, 3);
    return byFeatured.length > 0 ? byFeatured : result.items.slice(0, 3);
  }, [result.items]);

  const cards = result.items.filter((post) => post.id !== featured?.id);

  return (
    <section className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 lg:py-4'>
      <div className='page-enter-late rounded-2xl border border-border/80 bg-white/85 backdrop-blur-md shadow-lg p-3.5 sm:p-4 md:p-5'>
        <div className='mb-2.5 flex flex-col items-start gap-1 sm:flex-row sm:items-center sm:justify-between'>
          <p className='text-[11px] uppercase tracking-[0.16em] text-gold'>Search Articles</p>
          <p className='text-[11px] text-foreground-muted'>Type or tap a topic</p>
        </div>
        <div className='flex flex-col md:flex-row gap-2.5'>
          <label htmlFor='blog-search' className='sr-only'>
            Search blog articles
          </label>
          <input
            id='blog-search'
            type='search'
            name='q'
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder='Search guides, topics, materials, tags, and keywords'
            className='w-full rounded-xl border border-border bg-background px-3.5 py-2.5 sm:px-4 sm:py-3 text-[13px] sm:text-sm text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-gold/30'
          />
        </div>
        <div className='mt-3'>
          <p className='mb-2 text-[11px] uppercase tracking-[0.14em] text-foreground-muted'>Quick Topics</p>
          <div className='flex gap-2 overflow-x-auto pb-1 snap-x snap-mandatory [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden'>
            {searchSuggestions.map((suggestion) => (
              <button
                type='button'
                key={suggestion}
                onClick={() => setQuery(suggestion)}
                className='snap-start whitespace-nowrap text-[11px] sm:text-xs px-2.5 py-1.5 rounded-full border border-border bg-surface text-foreground-muted hover:text-foreground hover:border-gold/50 transition-colors'
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div id='blog-results' className='mt-4 lg:mt-6 scroll-mt-24' aria-busy={loading}>
        {failedKey === wantedKey && (
          <p role='alert' className='mb-4 rounded-xl border border-border bg-surface/60 px-4 py-3 text-sm text-foreground-muted'>
            That page didn&apos;t load. Check your connection, then{' '}
            <button type='button' onClick={() => setFailedKey('')} className='font-semibold text-[#8b5b10] underline underline-offset-2'>
              try again
            </button>
            .
          </p>
        )}
        {loading ? (
          <div className='space-y-6'>
            <BlogCardSkeleton />
            <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
              <BlogCardSkeleton />
              <BlogCardSkeleton />
            </div>
          </div>
        ) : result.items.length === 0 ? (
          <div className='rounded-xl border border-border p-6 sm:p-10 text-center'>
            <h2 className='font-display text-2xl sm:text-3xl text-foreground mb-3'>{debouncedQuery ? 'No blogs found' : 'No posts yet'}</h2>
            <p className='text-foreground-muted text-sm'>{debouncedQuery ? 'Try a different search phrase.' : 'Blog content will appear here once your first post is published.'}</p>

            {debouncedQuery && (
              <div className='mt-8 text-left'>
                <h3 className='font-display text-2xl text-foreground mb-3 text-center'>Suggested Articles</h3>
                <div className='grid grid-cols-1 md:grid-cols-3 gap-4'>
                  {searchSuggestions.map((suggestion) => (
                    <button
                      type='button'
                      key={suggestion}
                      onClick={() => setQuery(suggestion)}
                      className='rounded-xl border border-border p-4 bg-surface/50 text-left hover:border-gold/50 transition-colors'
                    >
                      <p className='text-sm font-semibold text-foreground'>{suggestion}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className='space-y-10'>
            {featured && (
              <div className='grid lg:grid-cols-12 gap-6 lg:gap-8'>
                <article className='lg:col-span-8 rounded-2xl border border-border overflow-hidden bg-background group'>
                  <Link href={`/blog/${featured.slug}`} className='block h-full cursor-pointer'>
                    <div className='relative aspect-video bg-surface'>
                      {featured.featuredImage ? (
                        <Image
                          src={featured.featuredImage}
                          alt={featured.featuredImageAlt || featured.title}
                          fill
                          priority
                          loading='eager'
                          className='object-cover transition-transform duration-500 group-hover:scale-[1.02]'
                          sizes='(max-width: 1024px) 100vw, 66vw'
                          quality={90}
                        />
                      ) : (
                        <div className='h-full w-full bg-linear-to-br from-surface to-background' />
                      )}
                    </div>
                    <div className='p-5 md:p-7'>
                      <p className='text-[11px] uppercase tracking-[0.18em] text-gold'>{featured.category.replace(/-/g, ' ')}</p>
                      <h2 className='mt-3 font-display text-2xl sm:text-3xl md:text-4xl leading-tight text-foreground group-hover:text-gold transition-colors'>{featured.title}</h2>
                      <p className='mt-3 text-sm md:text-base text-foreground-muted max-w-2xl'>{featured.excerpt}</p>
                    </div>
                  </Link>
                </article>

                <div className='lg:col-span-4 rounded-2xl border border-border bg-surface/60 p-5 md:p-6'>
                  <div className='flex items-center justify-between mb-5'>
                    <h3 className='font-display text-2xl text-foreground'>Featured Articles</h3>
                    <span className='text-[11px] uppercase tracking-[0.16em] text-gold'>Curated</span>
                  </div>
                  <div className='space-y-5'>
                    {featuredRail.map((post) => (
                      <article key={post.id} className='pb-5 border-b border-border/80 last:border-b-0 last:pb-0'>
                        <p className='text-[10px] uppercase tracking-[0.16em] text-gold mb-2'>{post.category.replace(/-/g, ' ')}</p>
                        <h4 className='text-base font-semibold leading-snug text-foreground'>
                          <Link href={`/blog/${post.slug}`} className='hover:text-gold transition-colors'>
                            {post.title}
                          </Link>
                        </h4>
                        <p className='mt-2 text-sm text-foreground-muted line-clamp-2'>{post.excerpt}</p>
                      </article>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {cards.length > 0 && (
              <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
                {cards.map((post, index) => (
                  <article key={post.id} className='rounded-xl border border-border overflow-hidden bg-background flex flex-col group'>
                    <Link href={`/blog/${post.slug}`} className='flex h-full flex-col cursor-pointer'>
                      <div className='relative aspect-16/10 bg-surface'>
                        {post.featuredImage ? (
                          <Image
                            src={post.featuredImage}
                            alt={post.featuredImageAlt || post.title}
                            fill
                            loading='lazy'
                            className='object-cover transition-transform duration-500 group-hover:scale-[1.03]'
                            sizes='(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw'
                            quality={75}
                          />
                        ) : (
                          <div className='h-full w-full bg-linear-to-br from-surface to-background' />
                        )}
                      </div>
                      <div className='p-5 flex flex-col grow'>
                        <p className='text-[10px] uppercase tracking-[0.16em] text-gold mb-2'>{post.category.replace(/-/g, ' ')}</p>
                        <h4 className='font-display text-2xl text-foreground leading-tight mb-2 group-hover:text-gold transition-colors'>{post.title}</h4>
                        <p className='text-sm text-foreground-muted leading-relaxed mb-5 grow'>{post.excerpt}</p>
                        <span className='text-sm font-semibold text-[#8b5b10] group-hover:text-[#734a0d] transition-colors'>Read Article</span>
                      </div>
                    </Link>
                  </article>
                ))}
              </div>
            )}

            {result.pageCount > 1 && (
            <nav aria-label='Blog pages' className='flex items-center justify-between rounded-xl border border-border bg-surface/40 px-4 py-3'>
              <button
                type='button'
                onClick={() => goTo(Math.max(1, page - 1))}
                disabled={page <= 1 || loading}
                className='min-h-11 px-4 py-2 rounded-lg border border-border text-sm text-foreground-muted disabled:opacity-50 disabled:cursor-not-allowed hover:text-foreground'
              >
                Previous
              </button>
              <p className='text-sm text-foreground-muted' aria-live='polite'>
                Page {page} of {Math.max(result.pageCount, page)}
              </p>
              <button
                type='button'
                onClick={() => goTo(page + 1)}
                disabled={loading || page >= result.pageCount}
                className='min-h-11 px-4 py-2 rounded-lg border border-border text-sm text-foreground-muted disabled:opacity-50 disabled:cursor-not-allowed hover:text-foreground'
              >
                Next
              </button>
            </nav>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
