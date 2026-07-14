import type { Metadata } from 'next';
import Image from 'next/image';
import { notFound } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import PageWrapper from '@/components/PageWrapper';
import SeoBreadcrumbJsonLd from '@/components/SeoBreadcrumbJsonLd';
import WhatsAppButton from '@/components/WhatsAppButton';
import BlogContentRenderer from '@/components/BlogContentRenderer';
import BlogShareActions from '@/components/blog/BlogShareActions';
import BlogViewTracker from '@/components/blog/BlogViewTracker';
import BlogConnectSection from '@/components/blog/BlogConnectSection';
import { getBlogPostBySlug, isBlogPostPubliclyVisible } from '@/lib/firestore';

const SITE_URL = 'https://worldofstone.co.za';

type BlogPostPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: BlogPostPageProps): Promise<Metadata> {
  const { slug } = await params;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || SITE_URL;
  const defaultOgImage = process.env.NEXT_PUBLIC_OG_IMAGE || `${siteUrl}/android-chrome-512x512.png`;
  const post = await getBlogPostBySlug(slug);

  if (!post || !isBlogPostPubliclyVisible(post)) {
    return {
      title: 'Blog Post',
    };
  }

  const socialImage = post.socialImage || post.featuredImage || defaultOgImage;
  const socialAlt = post.socialImageAlt || post.featuredImageAlt || 'World of Stone preview image';
  const socialTitle = post.socialTitle || `${post.title} | World of Stone`;
  const socialDescription = post.socialDescription || post.metaDescription || post.excerpt;

  return {
    title: post.title,
    description: post.metaDescription || post.excerpt,
    alternates: {
      canonical: `${siteUrl}/blog/${post.slug}`,
    },
    openGraph: {
      title: socialTitle,
      description: socialDescription,
      url: `${siteUrl}/blog/${post.slug}`,
      type: 'article',
      images: socialImage
        ? [
            {
              url: socialImage,
              alt: socialAlt,
            },
          ]
        : undefined,
    },
    twitter: {
      card: 'summary_large_image',
      title: socialTitle,
      description: socialDescription,
      images: socialImage ? [{ url: socialImage, alt: socialAlt }] : undefined,
    },
  };
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const { slug } = await params;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || SITE_URL;
  const post = await getBlogPostBySlug(slug);

  if (!post || !isBlogPostPubliclyVisible(post)) {
    notFound();
  }

  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.metaDescription || post.excerpt,
    image: post.featuredImage || undefined,
    author: {
      '@type': 'Organization',
      name: 'World of Stone',
    },
    datePublished: post.publishedAt ? new Date(post.publishedAt).toISOString() : undefined,
    dateModified: new Date(post.updatedAt).toISOString(),
    mainEntityOfPage: `${siteUrl}/blog/${post.slug}`,
  };

  return (
    <>
      <script type='application/ld+json' dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }} />
      <SeoBreadcrumbJsonLd
        siteUrl={siteUrl}
        items={[
          { name: 'Home', path: '/' },
          { name: 'Blog', path: '/blog' },
          { name: post.title, path: `/blog/${post.slug}` },
        ]}
      />
      <Navbar />
      <PageWrapper>
        <article className='max-w-4xl mx-auto px-6 lg:px-8 py-16'>
          <p className='text-[11px] uppercase tracking-[0.16em] text-gold mb-4'>{post.category.replace(/-/g, ' ')}</p>
          <h1 className='font-display text-5xl leading-tight text-foreground mb-6'>{post.title}</h1>
          <p className='text-base leading-relaxed text-foreground-muted mb-8'>{post.excerpt}</p>

          {post.featuredImage && (
            <div className='relative aspect-[16/9] rounded-xl overflow-hidden border border-border mb-10'>
              <Image src={post.featuredImage} alt={post.featuredImageAlt || post.title} fill className='object-cover' sizes='(max-width: 1024px) 100vw, 1024px' quality={90} />
            </div>
          )}

          <div className='mb-10'>
            <BlogShareActions title={post.title} excerpt={post.excerpt} url={`${siteUrl}/blog/${post.slug}`} />
          </div>

          <BlogViewTracker postId={post.id} slug={post.slug} />

          <BlogContentRenderer body={post.body} />

          <BlogConnectSection />
        </article>
      </PageWrapper>
      <Footer />
      <WhatsAppButton variant='floating' />
    </>
  );
}
