import Link from 'next/link';
import Image from 'next/image';
import { HiArrowRight, HiCheckCircle } from 'react-icons/hi';
import { CRAFT_PROOF } from '@/lib/siteFacts';
import type { Project } from '@/types';

/**
 * Makes the case for the quality of the work with the work itself: close-up
 * photos from finished jobs uploaded in the admin, plus any proof points
 * Zane's dad has approved in CRAFT_PROOF (siteFacts.ts). No made-up claims.
 */
export default function CraftsmanshipSection({ projects }: { projects: Project[] }) {
  // A second photo is usually a closer shot than the hero shot; fall back to the first.
  const photos = projects
    .map((p) => ({ src: p.images[1] ?? p.images[0], title: p.title, id: p.id }))
    .filter((p) => p.src)
    .slice(0, 4);
  if (photos.length === 0 && CRAFT_PROOF.length === 0) return null;

  return (
    <section className='py-24 md:py-32 px-6 lg:px-8 bg-surface'>
      <div className='max-w-7xl mx-auto grid lg:grid-cols-2 gap-14 lg:gap-20 items-center'>
        <div>
          <div className='inline-flex items-center gap-3 mb-6'>
            <div className='w-2 h-2 rounded-full bg-gold' />
            <span className='text-xs font-semibold tracking-widest uppercase text-stone'>Craftsmanship</span>
          </div>
          <h2 className='font-display text-4xl md:text-5xl font-light text-foreground leading-[1.12] mb-6'>The difference is in the details</h2>
          <p className='text-lg text-foreground-muted leading-relaxed mb-8'>
            Anyone can sell a slab. What lasts is how it&rsquo;s cut, joined, edged and fitted. Look closely at the seams, the sink cut-outs and the edges on our finished jobs, then come to the
            workshop and judge the work for yourself.
          </p>
          {CRAFT_PROOF.length > 0 && (
            <ul className='space-y-3 mb-10'>
              {CRAFT_PROOF.map((point) => (
                <li key={point} className='flex gap-3'>
                  <HiCheckCircle size={22} className='text-gold shrink-0 mt-0.5' />
                  <span className='text-foreground'>{point}</span>
                </li>
              ))}
            </ul>
          )}
          <div className='flex flex-col sm:flex-row gap-3'>
            <Link href='/projects' className='inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-foreground hover:bg-black text-white font-semibold rounded-lg transition-colors'>
              See finished jobs <HiArrowRight />
            </Link>
            <Link
              href='/#visit'
              className='inline-flex items-center justify-center gap-2 px-6 py-3.5 border-2 border-foreground/20 hover:border-foreground/40 text-foreground font-semibold rounded-lg transition-colors'
            >
              Visit the workshop
            </Link>
          </div>
        </div>
        {photos.length > 0 && (
          <div className='grid grid-cols-2 gap-3'>
            {photos.map((p, i) => (
              <Link
                key={p.id}
                href={`/projects/${p.id}`}
                className={`relative overflow-hidden rounded-xl bg-surface-2 ${i === 0 ? 'row-span-2 aspect-[3/4]' : 'aspect-square'} ${photos.length === 1 ? 'col-span-2' : ''}`}
              >
                <Image src={p.src} alt={p.title} fill sizes='(max-width: 1024px) 50vw, 25vw' className='object-cover hover:scale-105 transition-transform duration-700' />
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
