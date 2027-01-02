'use client';

import Reveal from './Reveal';
import { EASE } from '@/lib/motion';
import { YEARS_IN_BUSINESS } from '@/lib/siteFacts';

const stats = [
  { value: '200+', label: 'Stone Varieties' },
  { value: '500+', label: 'Projects Completed' },
  ...(YEARS_IN_BUSINESS ? [{ value: YEARS_IN_BUSINESS, label: 'Years of Excellence' }] : []),
  { value: '100%', label: 'In-House Installation' },
];

export default function StatsBanner() {
  return (
    <section className='bg-surface-2 border-y border-border'>
      <div className='max-w-7xl mx-auto px-6 lg:px-8 py-0'>
        <div className={`grid grid-cols-2 ${stats.length === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3'} divide-x divide-border`}>
          {stats.map((stat, i) => (
            <Reveal
              key={stat.label}
              y={16}
              duration={450}
              delay={i * 80}
              ease={EASE.out}
              className='flex flex-col items-center justify-center py-10 px-4'
            >
              <p className='font-display text-[2.4rem] md:text-[2.9rem] font-medium text-gold leading-none mb-2 tracking-tight'>{stat.value}</p>
              <p className='text-xs md:text-sm text-foreground/85 uppercase tracking-[0.16em] text-center font-medium'>{stat.label}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
