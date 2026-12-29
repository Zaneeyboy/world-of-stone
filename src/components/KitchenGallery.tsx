import Link from 'next/link';
import { HiArrowRight } from 'react-icons/hi';
import PhotoOverStone from './PhotoOverStone';
import StoneSurface, { stoneKindFor } from './StoneSurface';
import { MATERIAL_LABELS } from '@/lib/materials';
import type { MaterialType, Project } from '@/types';

const ORDER: MaterialType[] = ['granite', 'marble', 'quartz', 'quartzite', 'onyx'];

/**
 * Finished kitchens, grouped by stone. Uses only photos uploaded to projects in the admin,
 * and hides itself when there are none, so nothing made-up ever shows.
 */
export default function KitchenGallery({ projects }: { projects: Project[] }) {
  const kitchens = projects.filter((p) => p.category === 'kitchen' && p.images.length > 0);
  if (kitchens.length === 0) return null;

  const groups = ORDER.map((type) => ({ type, items: kitchens.filter((p) => p.materialTypes?.includes(type)) })).filter((g) => g.items.length > 0);
  const shown = (groups.length > 0 ? groups.flatMap((g) => g.items.slice(0, 2)) : kitchens).filter((p, i, all) => all.indexOf(p) === i).slice(0, 6);

  return (
    <section className='py-20 md:py-28 bg-background'>
      <div className='max-w-7xl mx-auto px-6 lg:px-8'>
        <div className='flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10'>
          <div>
            <span className='text-xs font-semibold uppercase tracking-[0.2em] text-gold'>Finished kitchens</span>
            <h2 className='font-display text-4xl md:text-5xl text-foreground mt-3'>See it in a real kitchen.</h2>
          </div>
          {groups.length > 0 && (
            <nav aria-label='Kitchens by stone' className='flex flex-wrap gap-2'>
              {groups.map((g) => (
                <Link key={g.type} href={`/projects?material=${g.type}`} className='rounded-full border border-border px-4 py-2 text-sm text-foreground-muted hover:border-gold hover:text-foreground transition-colors'>
                  {MATERIAL_LABELS[g.type]} <span className='text-foreground-muted/70'>({g.items.length})</span>
                </Link>
              ))}
            </nav>
          )}
        </div>

        <div className='grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4'>
          {shown.map((p, i) => {
            const stone = p.linkedMaterialNames?.[0] ?? (p.materialTypes?.[0] ? MATERIAL_LABELS[p.materialTypes[0]] : undefined);
            return (
              <Link key={p.id} href={`/projects/${p.id}`} className={`group relative overflow-hidden rounded-xl bg-surface-2 ${i === 0 ? 'col-span-2 row-span-2 aspect-square md:min-h-[28rem]' : 'aspect-4/3'}`}>
                <StoneSurface kind={stoneKindFor(p.materialTypes?.[0] ?? 'marble')} id={`kg-${p.id}`} className='absolute inset-0 h-full w-full' />
                <PhotoOverStone src={p.images[0]} alt={stone ? `${p.title}, ${stone}` : p.title} fill sizes={i === 0 ? '(min-width: 768px) 66vw, 100vw' : '(min-width: 768px) 33vw, 50vw'} className='object-cover transition-transform duration-700 group-hover:scale-105' />
                <div className='absolute inset-x-0 bottom-0 bg-linear-to-t from-black/70 to-transparent p-4'>
                  {stone && <p className='text-[11px] uppercase tracking-[0.16em] text-white/80'>{stone}</p>}
                  <p className='text-white font-medium leading-snug'>{p.title}</p>
                </div>
              </Link>
            );
          })}
        </div>

        <Link href='/projects' className='mt-8 inline-flex items-center gap-2 text-sm font-medium uppercase tracking-wider text-gold hover:text-gold-light'>
          All projects <HiArrowRight />
        </Link>
      </div>
    </section>
  );
}
