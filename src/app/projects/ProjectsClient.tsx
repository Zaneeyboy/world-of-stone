'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { HiAdjustments, HiChevronDown, HiSearch, HiX } from 'react-icons/hi';
import { AnimatePresence, motion } from 'framer-motion';
import type { MaterialType, Project } from '@/types';

const MATERIAL_LABELS: Record<MaterialType, string> = {
  granite: 'Granite',
  marble: 'Marble',
  quartz: 'Quartz',
  quartzite: 'Quartzite',
  limestone: 'Limestone',
  travertine: 'Travertine',
  sandstone: 'Sandstone',
  slate: 'Slate',
  onyx: 'Onyx',
  coral_stone: 'Coral Stone',
  flagstone: 'Flagstone',
  other: 'Other',
};

const CATEGORY_LABELS: Record<Project['category'], string> = {
  kitchen: 'Kitchen',
  flooring: 'Flooring',
  commercial: 'Commercial',
  bathroom: 'Bathroom',
  outdoor: 'Outdoor',
  other: 'Other',
};

type Sort = 'newest' | 'oldest' | 'featured';

interface AnimatedSelectOption {
  value: string;
  label: string;
}

function AnimatedSelect({ value, options, onChange, label, className = '' }: { value: string; options: AnimatedSelectOption[]; onChange: (value: string) => void; label: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;

    const handleOutsideClick = (event: MouseEvent) => {
      if (!containerRef.current) return;
      if (!containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  const selected = options.find((option) => option.value === value) ?? options[0];

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <span className='sr-only'>{label}</span>
      <motion.button
        type='button'
        onClick={() => setOpen((prev) => !prev)}
        whileTap={{ scale: 0.985 }}
        className={`w-full border border-border bg-surface px-3 py-2 text-left text-sm text-foreground transition-colors focus:outline-none focus:border-gold ${open ? 'border-gold shadow-[0_0_0_1px_rgba(199,105,31,0.35)]' : 'hover:border-gold/50'}`}
        aria-haspopup='listbox'
        aria-expanded={open}
      >
        <div className='flex items-center justify-between gap-2'>
          <span className='truncate'>{selected?.label}</span>
          <HiChevronDown className={`text-foreground-muted transition-transform duration-200 ${open ? 'rotate-180 text-gold' : ''}`} size={16} />
        </div>
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.985 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className='absolute right-0 mt-2 z-30 w-full min-w-44 overflow-hidden border border-gold/30 bg-surface shadow-[0_14px_34px_rgba(0,0,0,0.18)]'
          >
            <ul role='listbox' aria-label={label} className='max-h-64 overflow-auto p-1'>
              {options.map((option, index) => {
                const active = option.value === value;
                return (
                  <motion.li
                    key={option.value}
                    role='option'
                    aria-selected={active}
                    initial={{ opacity: 0, x: -6 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.12, delay: index * 0.02 }}
                  >
                    <button
                      type='button'
                      onClick={() => {
                        onChange(option.value);
                        setOpen(false);
                      }}
                      className={`w-full px-3 py-2 text-left text-sm transition-colors ${active ? 'bg-gold/15 text-gold' : 'text-foreground-muted hover:bg-gold/10 hover:text-foreground'}`}
                    >
                      {option.label}
                    </button>
                  </motion.li>
                );
              })}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function ProjectsClient({ projects }: { projects: Project[] }) {
  const [search, setSearch] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sort, setSort] = useState<Sort>('newest');
  const [locationFilter, setLocationFilter] = useState('');
  const [materialTypeFilter, setMaterialTypeFilter] = useState('');
  const [materialUseFilter, setMaterialUseFilter] = useState('');
  const [colorFilter, setColorFilter] = useState('');

  const uniqueLocations = useMemo(() => Array.from(new Set(projects.map((p) => p.location).filter(Boolean) as string[])).sort(), [projects]);
  const uniqueMaterialTypes = useMemo(() => {
    return Array.from(new Set(projects.flatMap((p) => p.materialTypes ?? []))).sort((a, b) => MATERIAL_LABELS[a].localeCompare(MATERIAL_LABELS[b]));
  }, [projects]);
  const uniqueMaterialUses = useMemo(() => Array.from(new Set(projects.flatMap((p) => p.materialUses ?? []))).sort(), [projects]);
  const uniqueColors = useMemo(() => Array.from(new Set(projects.flatMap((p) => p.colors ?? []))).sort(), [projects]);

  const sortOptions = useMemo<AnimatedSelectOption[]>(
    () => [
      { value: 'newest', label: 'Newest First' },
      { value: 'oldest', label: 'Oldest First' },
      { value: 'featured', label: 'Featured First' },
    ],
    [],
  );

  const locationOptions = useMemo<AnimatedSelectOption[]>(() => [{ value: '', label: 'All' }, ...uniqueLocations.map((location) => ({ value: location, label: location }))], [uniqueLocations]);
  const materialTypeOptions = useMemo<AnimatedSelectOption[]>(
    () => [{ value: '', label: 'All' }, ...uniqueMaterialTypes.map((type) => ({ value: type, label: MATERIAL_LABELS[type] }))],
    [uniqueMaterialTypes],
  );
  const materialUseOptions = useMemo<AnimatedSelectOption[]>(() => [{ value: '', label: 'All' }, ...uniqueMaterialUses.map((useCase) => ({ value: useCase, label: useCase }))], [uniqueMaterialUses]);
  const colorOptions = useMemo<AnimatedSelectOption[]>(() => [{ value: '', label: 'All' }, ...uniqueColors.map((color) => ({ value: color, label: color }))], [uniqueColors]);

  const filtered = useMemo(() => {
    let result = projects;

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      result = result.filter((p) => {
        return (
          p.title.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          (p.location?.toLowerCase().includes(q) ?? false) ||
          (p.linkedMaterialNames ?? []).some((m) => m.toLowerCase().includes(q)) ||
          (p.materialUses ?? []).some((u) => u.toLowerCase().includes(q))
        );
      });
    }

    if (locationFilter) result = result.filter((p) => p.location === locationFilter);
    if (materialTypeFilter) result = result.filter((p) => (p.materialTypes ?? []).includes(materialTypeFilter as MaterialType));
    if (materialUseFilter) result = result.filter((p) => (p.materialUses ?? []).includes(materialUseFilter));
    if (colorFilter) result = result.filter((p) => (p.colors ?? []).includes(colorFilter));

    if (sort === 'newest') {
      result = [...result].sort((a, b) => (b.completedAt ?? b.createdAt) - (a.completedAt ?? a.createdAt));
    } else if (sort === 'oldest') {
      result = [...result].sort((a, b) => (a.completedAt ?? a.createdAt) - (b.completedAt ?? b.createdAt));
    } else {
      result = [...result].sort((a, b) => Number(b.featured) - Number(a.featured));
    }

    return result;
  }, [projects, search, locationFilter, materialTypeFilter, materialUseFilter, colorFilter, sort]);

  const hasActiveFilters = !!locationFilter || !!materialTypeFilter || !!materialUseFilter || !!colorFilter;

  const clearFilters = () => {
    setLocationFilter('');
    setMaterialTypeFilter('');
    setMaterialUseFilter('');
    setColorFilter('');
  };

  return (
    <div className='max-w-7xl mx-auto px-6 lg:px-8 py-10 sm:py-14'>
      <div className='relative mb-5 sm:mb-6'>
        <HiSearch size={16} className='absolute left-4 top-1/2 -translate-y-1/2 text-foreground-muted pointer-events-none' />
        <input
          type='text'
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder='Search by project name, location, material, or use...'
          className='w-full bg-surface border border-border text-foreground text-sm pl-10 pr-4 py-3 focus:outline-none focus:border-gold placeholder-foreground-muted/50 transition-colors'
        />
      </div>

      <div className='grid grid-cols-1 min-[360px]:grid-cols-2 sm:flex items-stretch sm:items-center gap-2 mb-6'>
        <button
          onClick={() => setFiltersOpen((v) => !v)}
          className='flex items-center justify-center sm:justify-start gap-2 px-4 py-2 border border-border hover:border-gold text-sm font-medium transition-colors'
        >
          <HiAdjustments size={16} />
          Filters
        </button>
        <AnimatedSelect value={sort} onChange={(value) => setSort(value as Sort)} options={sortOptions} label='Sort projects' className='w-full min-[360px]:w-auto sm:min-w-44' />
        {hasActiveFilters && (
          <button onClick={clearFilters} className='text-xs text-foreground-muted hover:text-foreground underline sm:ml-1 min-[360px]:col-span-2 sm:col-auto text-center sm:text-left'>
            Clear filters
          </button>
        )}
      </div>

      <AnimatePresence initial={false}>
        {filtersOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10, height: 0 }}
            animate={{ opacity: 1, y: 0, height: 'auto' }}
            exit={{ opacity: 0, y: -8, height: 0 }}
            transition={{ duration: 0.24, ease: 'easeOut' }}
            className='mb-8 overflow-hidden'
          >
            <div className='p-6 border border-border bg-surface grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4'>
              <FilterSelect label='Location' value={locationFilter} onChange={setLocationFilter} options={locationOptions} />
              <FilterSelect label='Material Type' value={materialTypeFilter} onChange={setMaterialTypeFilter} options={materialTypeOptions} />
              <FilterSelect label='Material Use' value={materialUseFilter} onChange={setMaterialUseFilter} options={materialUseOptions} />
              <FilterSelect label='Color' value={colorFilter} onChange={setColorFilter} options={colorOptions} />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {filtered.length > 0 ? (
        <motion.div
          className='grid grid-cols-1 min-[680px]:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6 xl:gap-7'
          variants={{ visible: { transition: { staggerChildren: 0.06 } } }}
          initial='hidden'
          animate='visible'
        >
          {filtered.map((project) => (
            <motion.article
              key={project.id}
              variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0, transition: { duration: 0.35 } } }}
              className='group relative overflow-hidden border border-border hover:border-gold/40 transition-all duration-300 bg-surface'
            >
              <Link href={`/projects/${project.id}`} className='absolute inset-0 z-20' aria-label={`Open ${project.title}`} />
              <div className='relative aspect-4/3 overflow-hidden bg-surface-2'>
                {project.images?.[0] ? (
                  <Image
                    src={project.images[0]}
                    alt={project.title}
                    fill
                    sizes='(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw'
                    className='object-cover group-hover:scale-105 transition-transform duration-500'
                  />
                ) : (
                  <div className='absolute inset-0 bg-surface-2 stone-texture' />
                )}
                <span className='absolute top-3 left-3 px-2 py-0.5 bg-background/80 backdrop-blur-sm text-[10px] font-medium uppercase tracking-wider text-gold border border-gold/30'>
                  {CATEGORY_LABELS[project.category]}
                </span>
              </div>
              <div className='p-5'>
                <h2 className='font-display text-xl sm:text-2xl font-semibold mb-2 group-hover:text-gold transition-colors duration-200'>{project.title}</h2>
                <p className='text-sm text-foreground-muted line-clamp-2 mb-3'>{project.description}</p>
                <div className='flex flex-wrap gap-2 text-[11px]'>
                  {project.location && <span className='px-2 py-1 border border-border text-foreground-muted'>{project.location}</span>}
                  {(project.materialTypes ?? []).slice(0, 2).map((type) => (
                    <span key={type} className='px-2 py-1 border border-border text-foreground-muted capitalize'>
                      {MATERIAL_LABELS[type]}
                    </span>
                  ))}
                </div>
              </div>
            </motion.article>
          ))}
        </motion.div>
      ) : (
        <div className='py-24 text-center border border-border'>
          <p className='font-display text-2xl font-semibold mb-2'>No projects found</p>
          <p className='text-foreground-muted text-sm'>Try adjusting your filters.</p>
        </div>
      )}
    </div>
  );
}

function FilterSelect({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: AnimatedSelectOption[] }) {
  return (
    <div>
      <label className='text-xs font-semibold uppercase tracking-wider text-gold mb-2 block'>{label}</label>
      <AnimatedSelect value={value} onChange={onChange} options={options} label={label} />
    </div>
  );
}
