'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { BlogPost } from '@/types';
import { motion } from 'framer-motion';

interface BlogListSectionProps {
  initialQuery: string;
  searchSuggestions: string[];
}

interface BlogResponse {
  items: BlogPost[];
  page: number;
  pageSize: number;
  hasMore: boolean;
  total?: number;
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

export default function BlogListSection({ initialQuery, searchSuggestions }: BlogListSectionProps) {
  const [query, setQuery] = useState(initialQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<BlogResponse>({ items: [], page: 1, pageSize: 5, hasMore: false });

  useEffect(() => {
    setQuery(initialQuery);
    setDebouncedQuery(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query.trim());
      setPage(1);
    }, 320);

    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      try {
        const qs = new URLSearchParams();
        qs.set('page', String(page));
        if (debouncedQuery) qs.set('q', debouncedQuery);

        const res = await fetch(`/api/blog/search?${qs.toString()}`, { cache: 'no-store' });
        if (!res.ok) throw new Error('Failed to fetch blog data');

        const data = (await res.json()) as BlogResponse;
        if (!cancelled) setResult(data);
      } catch {
        if (!cancelled) {
          setResult({ items: [], page, pageSize: 5, hasMore: false });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [page, debouncedQuery]);

  const featured = result.items[0] ?? null;
  const featuredRail = useMemo(() => {
    const byFeatured = result.items.filter((post) => post.featured).slice(0, 3);
    return byFeatured.length > 0 ? byFeatured : result.items.slice(0, 3);
  }, [result.items]);

  const cards = result.items.filter((post) => post.id !== featured?.id);

  return (
    <section className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 lg:py-4'>
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className='rounded-2xl border border-border/80 bg-white/85 backdrop-blur-md shadow-lg p-3.5 sm:p-4 md:p-5'
      >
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
      </motion.div>

      <div className='mt-4 lg:mt-6'>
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
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.25 }} className='space-y-10'>
            {featured && (
              <div className='grid lg:grid-cols-12 gap-6 lg:gap-8'>
                <motion.article
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.32, ease: 'easeOut' }}
                  className='lg:col-span-8 rounded-2xl border border-border overflow-hidden bg-background group'
                >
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
                </motion.article>

                <motion.div
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.32, ease: 'easeOut', delay: 0.05 }}
                  className='lg:col-span-4 rounded-2xl border border-border bg-surface/60 p-5 md:p-6'
                >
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
                </motion.div>
              </div>
            )}

            {cards.length > 0 && (
              <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
                {cards.map((post, index) => (
                  <motion.article
                    key={post.id}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.3, ease: 'easeOut', delay: Math.min(index, 5) * 0.05 }}
                    className='rounded-xl border border-border overflow-hidden bg-background flex flex-col group'
                  >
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
                  </motion.article>
                ))}
              </div>
            )}

            <div className='flex items-center justify-between rounded-xl border border-border bg-surface/40 px-4 py-3'>
              <button
                type='button'
                onClick={() => setPage((prev) => Math.max(1, prev - 1))}
                disabled={page <= 1 || loading}
                className='px-3 py-2 rounded-lg border border-border text-sm text-foreground-muted disabled:opacity-50 disabled:cursor-not-allowed hover:text-foreground'
              >
                Previous
              </button>
              <p className='text-sm text-foreground-muted'>Page {page}</p>
              <button
                type='button'
                onClick={() => setPage((prev) => prev + 1)}
                disabled={!result.hasMore || loading}
                className='px-3 py-2 rounded-lg border border-border text-sm text-foreground-muted disabled:opacity-50 disabled:cursor-not-allowed hover:text-foreground'
              >
                Next
              </button>
            </div>
          </motion.div>
        )}
      </div>
    </section>
  );
}
