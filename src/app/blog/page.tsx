import type { Metadata } from 'next';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import WhatsAppButton from '@/components/WhatsAppButton';
import PageWrapper from '@/components/PageWrapper';
import SeoBreadcrumbJsonLd from '@/components/SeoBreadcrumbJsonLd';
import BlogListSection from '@/components/blog/BlogListSection';
import { getBlogPosts } from '@/lib/firestore';
import { absoluteUrl, getSiteUrl } from '@/lib/seo/config';
import type { BlogPost } from '@/types';

const SITE_URL = 'https://worldofstone.co.za';
const SEARCH_SUGGESTIONS = ['granite care', 'quartz countertops', 'stone installation', 'material guide'];

export const revalidate = 86400;

type BlogPageProps = {
  searchParams: Promise<{ q?: string }>;
};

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

function rankPosts(posts: BlogPost[], query: string): BlogPost[] {
  const q = query.trim();
  if (!q) return posts;

  return posts
    .map((post) => ({ post, score: scoreMatch(post, q) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || (b.post.publishedAt ?? b.post.createdAt) - (a.post.publishedAt ?? a.post.createdAt))
    .map((item) => item.post);
}

export async function generateMetadata({ searchParams }: BlogPageProps): Promise<Metadata> {
  const params = await searchParams;
  const queryText = (params.q ?? '').trim();
  const siteUrl = getSiteUrl();
  const ogImage = process.env.NEXT_PUBLIC_OG_IMAGE || `${siteUrl}/android-chrome-512x512.png`;
  const title = queryText ? `Search results for "${queryText}"` : 'Blog';
  const description = queryText ? `Search results in World of Stone Journal for ${queryText}.` : 'Professional stone insights, guides, and project intelligence from World of Stone.';
  const canonical = queryText ? `${siteUrl}/blog?q=${encodeURIComponent(queryText)}` : `${siteUrl}/blog`;

  return {
    title,
    description,
    alternates: {
      canonical,
      types: {
        'application/rss+xml': absoluteUrl('/feed.xml'),
      },
    },
    openGraph: {
      title: queryText ? `${title} | World of Stone` : 'Blog | World of Stone',
      description,
      url: canonical,
      type: 'website',
      images: ogImage ? [{ url: ogImage }] : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title: queryText ? `${title} | World of Stone` : 'Blog | World of Stone',
      description,
      images: ogImage ? [ogImage] : undefined,
    },
  };
}

export default async function BlogPage({ searchParams }: BlogPageProps) {
  const siteUrl = getSiteUrl();
  const params = await searchParams;
  const queryText = (params.q ?? '').trim();
  const posts = await getBlogPosts('published', 24).catch(() => []);
  const visiblePosts = rankPosts(posts, queryText);
  const collectionJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'World of Stone Journal',
    description: 'Professional stone insights, guides, and project intelligence from World of Stone.',
    url: queryText ? `${siteUrl}/blog?q=${encodeURIComponent(queryText)}` : `${siteUrl}/blog`,
    isPartOf: {
      '@type': 'WebSite',
      '@id': `${siteUrl}#website`,
      name: 'World of Stone',
      url: siteUrl,
      potentialAction: {
        '@type': 'SearchAction',
        target: `${siteUrl}/blog?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    },
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: visiblePosts.slice(0, 12).map((post, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        url: `${siteUrl}/blog/${post.slug}`,
        name: post.title,
      })),
    },
  };

  return (
    <>
      <script type='application/ld+json' dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionJsonLd) }} />
      <SeoBreadcrumbJsonLd
        siteUrl={siteUrl}
        items={[
          { name: 'Home', path: '/' },
          { name: 'Blog', path: '/blog' },
        ]}
      />
      <Navbar />
      <PageWrapper className='min-h-screen pt-18'>
        <section className='relative overflow-hidden'>
          <div className='absolute inset-0 bg-[radial-gradient(circle_at_80%_10%,rgba(212,175,55,0.18),transparent_40%),radial-gradient(circle_at_15%_85%,rgba(255,255,255,0.08),transparent_35%)]' />
          <div className='relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-14 lg:py-16'>
            <p className='text-[11px] font-semibold tracking-[0.24em] uppercase text-gold mb-4'>World of Stone Journal</p>
            <div className='grid lg:grid-cols-12 gap-10 items-end'>
              <div className='lg:col-span-8'>
                <h1 className='font-display text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-semibold leading-[0.96] text-foreground'>Professional Stone Knowledge, Curated for Real Projects</h1>
                <p className='mt-6 max-w-2xl text-base md:text-lg leading-relaxed text-foreground-muted'>
                  Technical material guides, design intelligence, and project-backed recommendations for architects, contractors, and premium residential clients.
                </p>
              </div>
              <div className='lg:col-span-4 rounded-2xl border border-border/70 bg-background/70 backdrop-blur-sm p-5'>
                <p className='text-[11px] uppercase tracking-[0.18em] text-gold'>Editorial Focus</p>
                <ul className='mt-3 space-y-2 text-sm text-foreground-muted'>
                  <li>Material performance and maintenance</li>
                  <li>Design-led installation planning</li>
                  <li>On-site lessons from completed work</li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        <BlogListSection initialQuery={queryText} searchSuggestions={SEARCH_SUGGESTIONS} />
      </PageWrapper>
      <Footer />
      <WhatsAppButton variant='floating' />
    </>
  );
}
