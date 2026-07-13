'use client';

import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import type { MaterialType } from '@/types';

interface CategoryCard {
  slug: MaterialType;
  name: string;
  count: number;
  image?: string;
}

interface MaterialCategoriesProps {
  categories: CategoryCard[];
}

const CATEGORY_COPY: Record<MaterialType, { desc: string; detail: string; fallbackImage: string }> = {
  granite: {
    desc: 'Durable, low-maintenance stone ideal for high-traffic surfaces and statement installations.',
    detail: 'Countertops · Flooring · Feature Walls',
    fallbackImage: 'https://imagedelivery.net/ecdEo-DBm7G7aeUYmdFLBA/ddc0ec99-84aa-4f56-47bc-8dda5d8ea700/w=1200',
  },
  marble: {
    desc: 'Elegant veining and refined character for premium interiors and timeless architectural spaces.',
    detail: 'Vanities · Walls · Staircases',
    fallbackImage: 'https://images.unsplash.com/photo-1567538096621-38d2284b23ff?auto=format&fit=crop&w=1200&q=85',
  },
  quartz: {
    desc: 'Engineered consistency with strong performance for modern kitchens and commercial worktops.',
    detail: 'Countertops · Islands · Retail Surfaces',
    fallbackImage: 'https://images.unsplash.com/photo-1600607688969-a5bfcd646154?auto=format&fit=crop&w=1200&q=85',
  },
  onyx: {
    desc: 'Distinctive translucency and dramatic movement for luxury accents and signature focal points.',
    detail: 'Backlit Panels · Bars · Feature Pieces',
    fallbackImage: 'https://images.unsplash.com/photo-1614292253389-bd2c1f89cd0e?auto=format&fit=crop&w=1200&q=85',
  },
  quartzite: { desc: '', detail: '', fallbackImage: '' },
  limestone: { desc: '', detail: '', fallbackImage: '' },
  travertine: { desc: '', detail: '', fallbackImage: '' },
  sandstone: { desc: '', detail: '', fallbackImage: '' },
  slate: { desc: '', detail: '', fallbackImage: '' },
  coral_stone: { desc: '', detail: '', fallbackImage: '' },
  flagstone: { desc: '', detail: '', fallbackImage: '' },
  other: { desc: '', detail: '', fallbackImage: '' },
};

export default function MaterialCategories({ categories }: MaterialCategoriesProps) {
  return (
    <section className='bg-background'>
      {/* Header */}
      <div className='max-w-7xl mx-auto px-6 lg:px-8 pt-20 pb-14'>
        <div className='flex flex-col md:flex-row md:items-end md:justify-between gap-6'>
          <div>
            <div className='flex items-center gap-3 mb-4'>
              <div className='h-px w-8 bg-gold' />
              <span className='text-[11px] font-semibold tracking-[0.28em] uppercase text-gold'>Our Materials</span>
            </div>
            <h2 className='font-display text-4xl md:text-5xl font-light text-foreground leading-tight'>Browse by Category</h2>
          </div>
          <p className='text-foreground-muted text-sm leading-relaxed max-w-xs md:text-right'>Each material type carries its own character. Discover the one that defines your space.</p>
        </div>
      </div>

      {/* Category grid */}
      <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'>
        {categories.map((cat, i) => (
          <motion.div
            key={cat.slug}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.45, delay: i * 0.08, ease: 'easeOut' }}
          >
            <Link href={`/catalog?material=${cat.slug}`} className='group relative flex flex-col justify-end h-72 lg:h-96 overflow-hidden border-r border-t border-border last:border-r-0'>
              {/* Stone image */}
              <Image
                src={cat.image || CATEGORY_COPY[cat.slug].fallbackImage}
                alt={cat.name}
                fill
                className='object-cover object-center transition-transform duration-700 group-hover:scale-105'
                sizes='(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw'
              />

              {/* Permanent dark gradient so text is always legible */}
              <div className='absolute inset-0 bg-linear-to-t from-black/92 via-black/58 via-45% to-black/12 group-hover:from-black/84 transition-all duration-500' />

              {/* Gold shimmer on hover */}
              <div className='absolute inset-0 bg-linear-to-br from-gold/0 to-gold/0 group-hover:from-gold/10 group-hover:to-gold/0 transition-all duration-500' />

              {/* Content */}
              <div className='relative z-10 p-7 md:p-8'>
                {/* Gold accent line */}
                <div className='h-px bg-gold/50 group-hover:bg-gold mb-4 transition-colors duration-300 w-8 group-hover:w-14' style={{ transitionProperty: 'width, background-color' }} />

                <h3 className='font-display text-[1.7rem] md:text-[1.9rem] font-semibold text-white mb-2 group-hover:text-gold-light transition-colors duration-300'>{cat.name}</h3>
                <p className='text-white/78 text-sm leading-relaxed mb-3 group-hover:text-white/92 transition-colors duration-300'>{CATEGORY_COPY[cat.slug].desc}</p>
                <div className='flex items-center justify-between gap-3'>
                  <p className='text-xs text-gold/85 uppercase tracking-[0.18em] group-hover:text-gold-light transition-colors duration-300'>{CATEGORY_COPY[cat.slug].detail}</p>
                  <span className='rounded-full bg-black/45 px-2.5 py-1 text-xs font-semibold text-white'>{cat.count}</span>
                </div>
              </div>

              {/* Bottom border accent */}
              <div className='absolute bottom-0 left-0 right-0 h-0.5 bg-gold/0 group-hover:bg-gold/60 transition-colors duration-500' />
            </Link>
          </motion.div>
        ))}
      </div>

      <div className='border-t border-border' />
    </section>
  );
}
