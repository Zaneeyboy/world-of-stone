import type { Metadata } from 'next';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import WhatsAppButton from '@/components/WhatsAppButton';
import PageWrapper from '@/components/PageWrapper';
import SeoBreadcrumbJsonLd from '@/components/SeoBreadcrumbJsonLd';
import BlogListSection from '@/components/blog/BlogListSection';
import { getPublicPosts } from '@/lib/publicData';
import { absoluteUrl, getSiteUrl, SHARE_IMAGE } from '@/lib/seo/config';
import { parsePage, rankPosts, searchBlog } from '@/lib/blogSearch';

const SITE_URL = getSiteUrl();
const SEARCH_SUGGESTIONS = ['granite care', 'quartz countertops', 'stone installation', 'material guide'];

export const revalidate = 86400;

type BlogPageProps = {
  searchParams: Promise<{ q?: string; page?: string }>;
};

export async function generateMetadata({ searchParams }: BlogPageProps): Promise<Metadata> {
  const params = await searchParams;
  const queryText = (params.q ?? '').trim();
  const page = parsePage(params.page);
  const siteUrl = getSiteUrl();
  const ogImage = process.env.NEXT_PUBLIC_OG_IMAGE || SHARE_IMAGE.url;
  const title = queryText ? `Search results for "${queryText}"` : 'Blog';
  const description = queryText ? `Search results in World of Stone Journal for ${queryText}.` : 'Professional stone insights, guides, and project intelligence from World of Stone.';
  const canonical = queryText ? `${siteUrl}/blog?q=${encodeURIComponent(queryText)}` : page > 1 ? `${siteUrl}/blog?page=${page}` : `${siteUrl}/blog`;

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
  const posts = await getPublicPosts();
  const visiblePosts = rankPosts(posts, queryText);
  const firstPage = searchBlog(posts, queryText, parsePage(params.page));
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

        <BlogListSection key={`${firstPage.query}:${firstPage.page}`} initialResult={firstPage} searchSuggestions={SEARCH_SUGGESTIONS} />
      </PageWrapper>
      <Footer />
      <WhatsAppButton variant='floating' />
    </>
  );
}
