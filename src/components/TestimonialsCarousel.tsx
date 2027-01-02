'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import type { Testimonial } from '@/types';
import { HiChevronLeft, HiChevronRight, HiStar } from 'react-icons/hi';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { EASE, motionVars, useSwapAfterExit } from '@/lib/motion';

interface TestimonialsCarouselProps {
  testimonials: Testimonial[];
  projectImagesById?: Record<string, string[]>;
}

const AUTOPLAY_MS = 7000;
const SLIDE_MS = 400;

export default function TestimonialsCarousel({ testimonials, projectImagesById = {} }: TestimonialsCarouselProps) {
  const [rawIndex, setIndex] = useState(0);
  // Paused while someone hovers, taps into it or reads with the keyboard, and never
  // moves by itself for people who've asked their device to reduce motion.
  const [paused, setPaused] = useState(false);
  const reducedMotion = useReducedMotion();

  const slides = useMemo(() => testimonials, [testimonials]);
  const index = slides.length > 0 ? rawIndex % slides.length : 0;
  // The old review slides out before the next one slides in.
  const { shown, leaving } = useSwapAfterExit(index, SLIDE_MS);
  const shownIndex = slides.length > 0 ? shown % slides.length : 0;

  useEffect(() => {
    if (slides.length <= 1 || paused || reducedMotion) return;

    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % slides.length);
    }, AUTOPLAY_MS);

    return () => window.clearInterval(timer);
  }, [slides.length, paused, reducedMotion]);

  if (slides.length === 0) return null;

  const goNext = () => setIndex((prev) => (prev % slides.length + 1) % slides.length);
  const goPrev = () => setIndex((prev) => (prev % slides.length - 1 + slides.length) % slides.length);

  const active = slides[shownIndex];
  const stars = Math.max(1, Math.min(5, active.rating ?? 5));
  const projectImages = active.linkedProjectId ? (projectImagesById[active.linkedProjectId] ?? []) : [];
  const visualImages = (active.proofImages?.length ?? 0) > 0 ? (active.proofImages ?? []) : projectImages;
  const hasVisuals = visualImages.length > 0;

  const initials = active.clientName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((chunk) => chunk[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <section
      aria-roledescription='carousel'
      aria-label='What our clients say'
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPaused(false);
      }}
      className='max-w-5xl mx-auto rounded-2xl border border-border bg-white p-5 md:p-7 shadow-[0_14px_36px_rgba(0,0,0,0.09)]'
    >
      <div className='flex items-center justify-between gap-4 mb-5'>
        <p className='text-xs uppercase tracking-[0.16em] text-foreground-muted'>Trusted by Clients</p>
        <div className='flex items-center gap-2'>
          <button
            type='button'
            onClick={goPrev}
            className='inline-flex h-10 w-10 items-center justify-center rounded-full border border-border text-foreground-muted hover:text-foreground hover:border-gold transition-colors'
            aria-label='Previous review'
          >
            <HiChevronLeft size={16} />
          </button>
          <button
            type='button'
            onClick={goNext}
            className='inline-flex h-10 w-10 items-center justify-center rounded-full border border-border text-foreground-muted hover:text-foreground hover:border-gold transition-colors'
            aria-label='Next review'
          >
            <HiChevronRight size={16} />
          </button>
        </div>
      </div>

      <div
        key={`slide-${shownIndex}`}
        className={`rounded-2xl border border-border bg-surface p-5 md:p-6 ${leaving ? 'wos-exit' : 'wos-enter'}`}
        style={motionVars({ x: 24, exitX: -24, duration: SLIDE_MS, ease: EASE.out })}
        aria-live={paused || reducedMotion ? 'polite' : 'off'}
      >
        <article className={`grid gap-6 min-h-[320px] ${hasVisuals ? 'grid-cols-1 lg:grid-cols-2 items-start' : 'grid-cols-1 items-center'}`}>
          <div className={`space-y-4 ${hasVisuals ? '' : 'max-w-3xl mx-auto text-center py-6 md:py-8'}`}>
            {!hasVisuals && <p className='text-5xl md:text-6xl leading-none text-gold/25 select-none'>“</p>}

            <div className={`inline-flex items-center gap-3 ${hasVisuals ? '' : 'justify-center w-full -mt-2'}`}>
              <div className='h-11 w-11 rounded-full bg-linear-to-br from-stone to-gold text-white text-sm font-semibold inline-flex items-center justify-center'>{initials || 'WS'}</div>
              <div>
                <p className='text-sm font-semibold text-foreground'>{active.clientName}</p>
                <p className='text-xs text-foreground-muted'>
                  {active.source === 'google' ? (
                    active.reviewUrl ? (
                      <a href={active.reviewUrl} target='_blank' rel='noopener noreferrer' className='underline-offset-2 hover:underline'>
                        Google review{active.reviewDate ? `, ${new Date(active.reviewDate).toLocaleDateString('en-TT', { month: 'short', year: 'numeric' })}` : ''}
                      </a>
                    ) : (
                      `Google review${active.reviewDate ? `, ${new Date(active.reviewDate).toLocaleDateString('en-TT', { month: 'short', year: 'numeric' })}` : ''}`
                    )
                  ) : (
                    active.clientCompany || active.projectTitle || 'World of Stone Client'
                  )}
                </p>
              </div>
            </div>

            <div role='img' aria-label={`${stars} out of 5 stars`} className={`flex items-center gap-0.5 text-gold ${hasVisuals ? '' : 'justify-center'}`}>
              {Array.from({ length: stars }).map((_, i) => (
                <HiStar key={i} size={14} />
              ))}
            </div>

            <p className={`text-foreground font-medium ${hasVisuals ? 'text-lg md:text-xl leading-8' : 'text-xl md:text-2xl leading-9 md:leading-10 max-w-2xl mx-auto'}`}>
              &ldquo;{active.testimonialText}&rdquo;
            </p>

            {!hasVisuals && <div className='h-px w-16 mx-auto bg-gold/35' />}
          </div>

          {hasVisuals && (
            <div className='space-y-3'>
              <p className='text-[11px] uppercase tracking-[0.14em] text-foreground-muted'>{(active.proofImages?.length ?? 0) > 0 ? 'Submitted Images' : 'Project Images'}</p>
              <div className='grid grid-cols-3 gap-2.5'>
                {visualImages.slice(0, 3).map((img, idx) => (
                  <div key={`${img}-${idx}`} className='relative aspect-[4/3] overflow-hidden rounded-lg border border-border bg-white'>
                    <Image src={img} alt={`Project visual ${idx + 1}`} fill sizes='220px' className='object-cover' />
                  </div>
                ))}
              </div>
            </div>
          )}
        </article>
      </div>

      <div className='mt-5 flex items-center justify-center gap-1.5'>
        {slides.map((item, i) => (
          <button
            key={item.id}
            type='button'
            onClick={() => setIndex(i)}
            className={`h-2 rounded-full transition-all ${i === index ? 'w-7 bg-gold' : 'w-2 bg-border hover:bg-gold/50'}`}
            aria-label={`Show testimonial ${i + 1}`}
          />
        ))}
      </div>
    </section>
  );
}
