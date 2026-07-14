import Link from 'next/link';
import Image from 'next/image';
import type { BlogPost } from '@/types';

interface Props {
  posts: BlogPost[];
}

export default function FeaturedBlogPost({ posts }: Props) {
  if (!posts.length) return null;

  const [primary, ...secondary] = posts;

  return (
    <section className='py-20 border-t border-border bg-surface'>
      <div className='max-w-7xl mx-auto px-6 lg:px-8'>
        <div className='flex items-center gap-3 mb-4'>
          <div className='h-px w-8 bg-gold' />
          <span className='text-xs font-semibold tracking-[0.2em] uppercase text-gold'>From Our Blog</span>
        </div>
        <h2 className='font-display text-4xl font-light text-foreground mb-10 leading-tight'>Featured Insight</h2>

        <div className='grid grid-cols-1 lg:grid-cols-3 gap-6'>
          <article className='lg:col-span-2 rounded-xl overflow-hidden border border-border bg-background'>
            <div className='relative aspect-[16/9] bg-surface'>
              {primary.featuredImage ? (
                <Image src={primary.featuredImage} alt={primary.featuredImageAlt || primary.title} fill className='object-cover' sizes='(max-width: 1024px) 100vw, 70vw' quality={90} />
              ) : (
                <div className='h-full w-full bg-linear-to-br from-surface to-background' />
              )}
            </div>
            <div className='p-7'>
              <p className='text-[11px] uppercase tracking-[0.16em] text-gold mb-3'>{primary.category.replace(/-/g, ' ')}</p>
              <h3 className='font-display text-3xl text-foreground leading-tight mb-3'>{primary.title}</h3>
              <p className='text-sm text-foreground-muted leading-relaxed mb-5'>{primary.excerpt}</p>
              <Link href={`/blog/${primary.slug}`} className='text-sm font-semibold text-[#8b5b10] hover:text-[#734a0d] transition-colors'>
                Read Featured Post
              </Link>
            </div>
          </article>

          <div className='space-y-4'>
            {secondary.map((post) => (
              <article key={post.id} className='rounded-xl border border-border p-5 bg-background'>
                <p className='text-[11px] uppercase tracking-[0.16em] text-gold mb-2'>{post.category.replace(/-/g, ' ')}</p>
                <h3 className='font-display text-2xl text-foreground leading-tight mb-2'>{post.title}</h3>
                <p className='text-sm text-foreground-muted mb-3 leading-relaxed'>{post.excerpt}</p>
                <Link href={`/blog/${post.slug}`} className='text-sm font-semibold text-[#8b5b10] hover:text-[#734a0d] transition-colors'>
                  Read More
                </Link>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
