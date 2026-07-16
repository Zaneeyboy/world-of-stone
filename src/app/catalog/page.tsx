'use client';

import { Suspense, useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import WhatsAppButton from '@/components/WhatsAppButton';
import SeoBreadcrumbJsonLd from '@/components/SeoBreadcrumbJsonLd';
import ProductCard from '@/components/ProductCard';
import { ProductListingSkeletonCard } from '@/components/Skeleton';
import type { Product, MaterialType, FilterState, SortOption, Promotion } from '@/types';
import { getActivePromotions, getProducts } from '@/lib/firestore';
import { HiAdjustments, HiX, HiSearch, HiChevronDown } from 'react-icons/hi';
import { motion, AnimatePresence } from 'framer-motion';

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

const CHARACTERISTICS = [
  { key: 'veining', label: 'Veining' },
  { key: 'speckled', label: 'Speckled' },
  { key: 'glassParticles', label: 'Glass Particles' },
  { key: 'crystalFilled', label: 'Crystal Filled' },
  { key: 'porous', label: 'Porous' },
  { key: 'fossils', label: 'Fossils' },
  { key: 'layered', label: 'Layered' },
  { key: 'variegated', label: 'Variegated' },
  { key: 'translucent', label: 'Translucent' },
  { key: 'metallic', label: 'Metallic' },
] as const;

const PRICE_BREAKPOINTS = [0, 100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 80000, 120000] as const;

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'newest', label: 'Newest First' },
  { value: 'most_viewed', label: 'Most Popular' },
  { value: 'featured', label: 'Featured' },
  { value: 'price_asc', label: 'Price: Low → High' },
  { value: 'price_desc', label: 'Price: High → Low' },
];

const defaultFilters: FilterState = {
  materialType: '',
  color: '',
  priceMin: '',
  priceMax: '',
  availability: '',
};

const PAGE_SIZE_OPTIONS = [9, 12, 18] as const;
const SITE_URL = 'https://worldofstone.co.za';

interface AnimatedSelectOption<T extends string | number> {
  value: T;
  label: string;
}

function AnimatedSelect<T extends string | number>({
  value,
  options,
  onChange,
  label,
  className = '',
}: {
  value: T;
  options: AnimatedSelectOption<T>[];
  onChange: (value: T) => void;
  label: string;
  className?: string;
}) {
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
                    key={String(option.value)}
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

function CatalogContent() {
  const searchParams = useSearchParams();

  const [products, setProducts] = useState<Product[]>([]);
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [loading, setLoading] = useState(true);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState<number>(PAGE_SIZE_OPTIONS[0]);

  const [filters, setFilters] = useState<FilterState>({
    ...defaultFilters,
    materialType: (searchParams.get('material') as MaterialType) || '',
  });
  const [sort, setSort] = useState<SortOption>((searchParams.get('sort') as SortOption) || 'newest');
  const [colorTagFilters, setColorTagFilters] = useState<string[]>([]);
  const [characteristicFilters, setCharacteristicFilters] = useState<string[]>([]);
  const [useCaseFilters, setUseCaseFilters] = useState<string[]>([]);
  const [priceRangeFilter, setPriceRangeFilter] = useState<string>('');
  const [countryFilter, setCountryFilter] = useState('');

  const perPageOptions = useMemo(() => PAGE_SIZE_OPTIONS.map((size) => ({ value: size, label: `${size} items` })), []);
  const sortSelectOptions = useMemo(() => SORT_OPTIONS.map((opt) => ({ value: opt.value, label: opt.label })), []);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    try {
      const [data, activePromotions] = await Promise.all([getProducts(filters, sort, 48), getActivePromotions()]);
      setProducts(data);
      setPromotions(activePromotions);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [filters, sort]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchQuery(searchInput.trim());
    }, 250);

    return () => clearTimeout(timer);
  }, [searchInput]);

  const updateFilter = <K extends keyof FilterState>(key: K, value: FilterState[K]) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const clearFilters = () => {
    setFilters(defaultFilters);
    setColorTagFilters([]);
    setCharacteristicFilters([]);
    setUseCaseFilters([]);
    setPriceRangeFilter('');
    setCountryFilter('');
  };

  const hasFilters =
    Object.values(filters).some((v) => v !== '') || colorTagFilters.length > 0 || characteristicFilters.length > 0 || useCaseFilters.length > 0 || !!priceRangeFilter || !!countryFilter;

  const searchScopedProducts = useMemo(() => {
    if (!searchQuery.trim()) return products;
    const q = searchQuery.toLowerCase();
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.color.toLowerCase().includes(q) ||
        p.colorTags?.some((t) => t.toLowerCase().includes(q)) ||
        p.materialType.toLowerCase().includes(q) ||
        (p.origin?.toLowerCase().includes(q) ?? false) ||
        (p.countryOfOrigin?.toLowerCase().includes(q) ?? false) ||
        p.useCases?.some((u) => u.toLowerCase().includes(q)) ||
        p.categories?.some((c) => c.toLowerCase().includes(q)),
    );
  }, [products, searchQuery]);

  const availableMaterialTypes = useMemo(() => {
    const values = new Set<MaterialType>();
    searchScopedProducts.forEach((p) => values.add(p.materialType));
    return Array.from(values)
      .sort((a, b) => MATERIAL_LABELS[a].localeCompare(MATERIAL_LABELS[b]))
      .map((value) => ({ value, label: MATERIAL_LABELS[value] }));
  }, [searchScopedProducts]);

  const uniqueColorTags = useMemo(() => {
    const set = new Set<string>();
    searchScopedProducts.forEach((p) => {
      p.colorTags?.forEach((t) => set.add(t));
      if (p.color) set.add(p.color);
    });
    return Array.from(set).sort();
  }, [searchScopedProducts]);

  const availableCharacteristics = useMemo(() => {
    return CHARACTERISTICS.filter(({ key }) => searchScopedProducts.some((p) => p.characteristics?.[key]));
  }, [searchScopedProducts]);

  const uniqueCountries = useMemo(() => {
    const set = new Set<string>();
    searchScopedProducts.forEach((p) => {
      const country = p.origin || p.countryOfOrigin;
      if (country) set.add(country);
    });
    return Array.from(set).sort();
  }, [searchScopedProducts]);

  const uniqueCategories = useMemo(() => {
    const set = new Set<string>();
    searchScopedProducts.forEach((p) => p.categories?.forEach((category) => set.add(category)));
    return Array.from(set).sort();
  }, [searchScopedProducts]);

  const priceRanges = useMemo(() => {
    const ranges: Array<{ key: string; label: string; min: number; max: number }> = [];
    for (let i = 0; i < PRICE_BREAKPOINTS.length - 1; i++) {
      const min = PRICE_BREAKPOINTS[i];
      const max = PRICE_BREAKPOINTS[i + 1];
      ranges.push({ key: `${min}-${max}`, label: `TTD ${min.toLocaleString()} - ${max.toLocaleString()}`, min, max });
    }

    const last = PRICE_BREAKPOINTS[PRICE_BREAKPOINTS.length - 1];
    ranges.push({ key: `${last}-plus`, label: `TTD ${last.toLocaleString()}+`, min: last, max: Number.POSITIVE_INFINITY });
    return ranges;
  }, []);

  const materialCounts = useMemo(() => {
    const counts = searchScopedProducts.reduce<Record<string, number>>((acc, product) => {
      acc[product.materialType] = (acc[product.materialType] ?? 0) + 1;
      return acc;
    }, {});
    return counts;
  }, [searchScopedProducts]);

  const filteredProducts = useMemo(() => {
    let result = products;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.color.toLowerCase().includes(q) ||
          p.colorTags?.some((t) => t.toLowerCase().includes(q)) ||
          p.materialType.toLowerCase().includes(q) ||
          (p.origin?.toLowerCase().includes(q) ?? false) ||
          (p.countryOfOrigin?.toLowerCase().includes(q) ?? false) ||
          p.useCases?.some((u) => u.toLowerCase().includes(q)) ||
          p.categories?.some((c) => c.toLowerCase().includes(q)),
      );
    }
    if (colorTagFilters.length > 0) {
      result = result.filter((p) => colorTagFilters.every((tag) => p.colorTags?.includes(tag) || p.color === tag));
    }

    if (characteristicFilters.length > 0) {
      result = result.filter((p) => characteristicFilters.every((char) => p.characteristics?.[char as keyof NonNullable<Product['characteristics']>]));
    }

    if (useCaseFilters.length > 0) {
      result = result.filter((p) => useCaseFilters.every((useCase) => p.categories?.includes(useCase)));
    }

    if (priceRangeFilter) {
      const range = priceRanges.find((r) => r.key === priceRangeFilter);
      if (range) {
        result = result.filter((p) => {
          const effectivePrice = p.pricePerSqFt ?? p.pricePerSheet ?? p.price ?? null;
          if (effectivePrice === null || effectivePrice === undefined) return false;
          return effectivePrice >= range.min && effectivePrice < range.max;
        });
      }
    }

    if (countryFilter) result = result.filter((p) => (p.origin || p.countryOfOrigin) === countryFilter);
    return result;
  }, [products, searchQuery, colorTagFilters, characteristicFilters, useCaseFilters, priceRangeFilter, countryFilter, priceRanges]);

  const catalogJsonLd = useMemo(() => {
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || SITE_URL;
    return {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'CollectionPage',
          '@id': `${siteUrl}/catalog#collection`,
          url: `${siteUrl}/catalog`,
          name: 'Stone Material Catalog',
          description: 'Catalog of stone materials, finishes, and applications offered by World of Stone.',
        },
        {
          '@type': 'ItemList',
          '@id': `${siteUrl}/catalog#list`,
          itemListElement: filteredProducts.slice(0, 100).map((product, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: product.name,
            url: `${siteUrl}/product/${product.slug || product.id}`,
          })),
        },
      ],
    };
  }, [filteredProducts]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / itemsPerPage));

  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    const end = start + itemsPerPage;
    return filteredProducts.slice(start, end);
  }, [filteredProducts, currentPage, itemsPerPage]);

  const pageStart = filteredProducts.length === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
  const pageEnd = Math.min(currentPage * itemsPerPage, filteredProducts.length);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, filters, sort, colorTagFilters, characteristicFilters, useCaseFilters, priceRangeFilter, countryFilter, itemsPerPage]);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  return (
    <>
      <script type='application/ld+json' dangerouslySetInnerHTML={{ __html: JSON.stringify(catalogJsonLd) }} />
      <SeoBreadcrumbJsonLd
        siteUrl={process.env.NEXT_PUBLIC_SITE_URL || SITE_URL}
        items={[
          { name: 'Home', path: '/' },
          { name: 'Catalog', path: '/catalog' },
        ]}
      />
      <Navbar />
      <motion.main className='min-h-screen pt-24' initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: 'easeOut' }}>
        <section className='relative overflow-hidden border-b border-border'>
          <div className='absolute inset-0 bg-[radial-gradient(circle_at_80%_10%,rgba(212,175,55,0.18),transparent_40%),radial-gradient(circle_at_15%_85%,rgba(255,255,255,0.08),transparent_35%)]' />
          <div className='relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-14 lg:py-16'>
            <p className='text-[11px] font-semibold tracking-[0.24em] uppercase text-gold mb-4'>Our Collection</p>
            <div>
              <div className='max-w-3xl'>
                <h1 className='font-display text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-semibold leading-[0.96] text-foreground'>Stone Material Catalog</h1>
                <p className='mt-6 max-w-2xl text-base md:text-lg leading-relaxed text-foreground-muted'>
                  Browse premium natural stone and engineered materials. Search, filter, and compare options by finish, color, and project use.
                </p>

                <div className='relative mt-7'>
                  <HiSearch size={16} className='absolute left-4 top-1/2 -translate-y-1/2 text-foreground-muted pointer-events-none' />
                  <input
                    type='text'
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    placeholder='Search by name, material, color, country, or use...'
                    className='w-full rounded-2xl bg-[linear-gradient(180deg,rgba(255,255,255,0.96),rgba(246,242,234,0.88))] border border-border text-foreground text-sm pl-10 pr-11 py-3.5 focus:outline-none focus:border-gold placeholder-foreground-muted/55 transition-colors'
                  />
                  {searchInput && (
                    <button onClick={() => setSearchInput('')} className='absolute right-4 top-1/2 -translate-y-1/2 text-foreground-muted hover:text-foreground'>
                      <HiX size={14} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8'>
          {/* Toolbar */}
          <div className='flex flex-col gap-3 sm:gap-4 mb-6 sm:mb-8'>
            {/* Left: filter toggle + active chips */}
            <div className='flex items-center gap-2 sm:gap-3 flex-wrap'>
              <button onClick={() => setFiltersOpen(!filtersOpen)} className='flex items-center gap-2 px-4 py-2 border border-border hover:border-gold text-sm font-medium transition-colors'>
                <HiAdjustments size={16} />
                Filters
                {hasFilters && <span className='w-4 h-4 rounded-full bg-gold text-background text-[10px] flex items-center justify-center font-bold'>✓</span>}
              </button>
              {filters.materialType && (
                <span className='flex items-center gap-1 px-3 py-1 bg-gold/10 border border-gold/30 text-gold text-xs'>
                  {filters.materialType}
                  <button onClick={() => updateFilter('materialType', '')}>
                    <HiX size={12} />
                  </button>
                </span>
              )}
              {colorTagFilters.map((tag) => (
                <span key={tag} className='flex items-center gap-1 px-3 py-1 bg-gold/10 border border-gold/30 text-gold text-xs'>
                  {tag}
                  <button onClick={() => setColorTagFilters((prev) => prev.filter((t) => t !== tag))}>
                    <HiX size={12} />
                  </button>
                </span>
              ))}
              {characteristicFilters.map((char) => (
                <span key={char} className='flex items-center gap-1 px-3 py-1 bg-gold/10 border border-gold/30 text-gold text-xs'>
                  {CHARACTERISTICS.find((c) => c.key === char)?.label ?? char}
                  <button onClick={() => setCharacteristicFilters((prev) => prev.filter((c) => c !== char))}>
                    <HiX size={12} />
                  </button>
                </span>
              ))}
              {useCaseFilters.map((useCase) => (
                <span key={useCase} className='flex items-center gap-1 px-3 py-1 bg-gold/10 border border-gold/30 text-gold text-xs'>
                  {useCase}
                  <button onClick={() => setUseCaseFilters((prev) => prev.filter((u) => u !== useCase))}>
                    <HiX size={12} />
                  </button>
                </span>
              ))}
              {priceRangeFilter && (
                <span className='flex items-center gap-1 px-3 py-1 bg-gold/10 border border-gold/30 text-gold text-xs'>
                  {priceRanges.find((r) => r.key === priceRangeFilter)?.label}
                  <button onClick={() => setPriceRangeFilter('')}>
                    <HiX size={12} />
                  </button>
                </span>
              )}
              {countryFilter && (
                <span className='flex items-center gap-1 px-3 py-1 bg-gold/10 border border-gold/30 text-gold text-xs'>
                  {countryFilter}
                  <button onClick={() => setCountryFilter('')}>
                    <HiX size={12} />
                  </button>
                </span>
              )}
              {hasFilters && (
                <button onClick={clearFilters} className='text-xs text-foreground-muted hover:text-foreground underline'>
                  Clear all
                </button>
              )}
            </div>

            {/* Right: sort + count */}
            <div className='grid grid-cols-1 min-[360px]:grid-cols-2 sm:flex items-stretch sm:items-center gap-2 sm:gap-4 w-full'>
              <span className='text-xs text-foreground-muted self-center min-[360px]:col-span-2 sm:col-auto'>
                {pageStart}-{pageEnd} of {filteredProducts.length} materials
              </span>
              <div className='flex items-center gap-2 min-[360px]:col-span-1'>
                <label className='text-xs text-foreground-muted'>Per page</label>
                <AnimatedSelect<number> value={itemsPerPage} options={perPageOptions} onChange={setItemsPerPage} label='Items per page' className='w-full sm:w-35' />
              </div>
              <AnimatedSelect<SortOption> value={sort} onChange={setSort} options={sortSelectOptions} label='Sort products' className='w-full min-[360px]:col-span-1 sm:w-55' />
            </div>
          </div>

          <div className='mb-5 sm:mb-6 overflow-x-auto'>
            <div className='flex min-w-max items-center gap-2'>
              <button
                onClick={() => updateFilter('materialType', '')}
                className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs transition-colors ${
                  filters.materialType === '' ? 'border-gold bg-gold/15 text-gold' : 'border-border text-foreground-muted hover:border-gold/50 hover:text-foreground'
                }`}
              >
                All
                <span className='rounded-full bg-black/20 px-2 py-0.5 text-[10px]'>{products.length}</span>
              </button>

              {availableMaterialTypes.map((type) => (
                <button
                  key={type.value}
                  onClick={() => updateFilter('materialType', type.value)}
                  className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs transition-colors ${
                    filters.materialType === type.value ? 'border-gold bg-gold/15 text-gold' : 'border-border text-foreground-muted hover:border-gold/50 hover:text-foreground'
                  }`}
                >
                  {type.label}
                  <span className='rounded-full bg-black/20 px-2 py-0.5 text-[10px]'>{materialCounts[type.value] ?? 0}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Filter panel */}
          <AnimatePresence initial={false}>
            {filtersOpen && (
              <motion.div
                initial={{ opacity: 0, y: -10, height: 0 }}
                animate={{ opacity: 1, y: 0, height: 'auto' }}
                exit={{ opacity: 0, y: -8, height: 0 }}
                transition={{ duration: 0.24, ease: 'easeOut' }}
                className='mb-8 overflow-hidden'
              >
                <div className='p-6 border border-border bg-surface grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6'>
                  {/* Material type */}
                  <div>
                    <label className='text-xs font-semibold uppercase tracking-wider text-gold mb-3 block'>Material Type</label>
                    <div className='flex flex-col gap-2'>
                      {availableMaterialTypes.map((type) => (
                        <label key={type.value} className='flex items-center gap-2 cursor-pointer text-sm text-foreground-muted hover:text-foreground'>
                          <input type='radio' name='materialType' checked={filters.materialType === type.value} onChange={() => updateFilter('materialType', type.value)} className='accent-gold' />
                          {type.label}
                        </label>
                      ))}
                      <label className='flex items-center gap-2 cursor-pointer text-sm text-foreground-muted hover:text-foreground'>
                        <input type='radio' name='materialType' checked={filters.materialType === ''} onChange={() => updateFilter('materialType', '')} className='accent-gold' />
                        All Types
                      </label>
                    </div>
                  </div>

                  {/* Color Tags */}
                  <div>
                    <label className='text-xs font-semibold uppercase tracking-wider text-gold mb-3 block'>Color Tags</label>
                    {uniqueColorTags.length > 0 ? (
                      <div className='flex flex-wrap gap-2'>
                        {uniqueColorTags.map((tag) => (
                          <button
                            key={tag}
                            onClick={() => setColorTagFilters((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]))}
                            className={`px-2.5 py-1 text-xs border transition-colors ${
                              colorTagFilters.includes(tag) ? 'border-gold bg-gold/15 text-gold' : 'border-border text-foreground-muted hover:border-gold/50 hover:text-foreground'
                            }`}
                          >
                            {tag}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className='text-xs text-foreground-muted'>No color tags yet</p>
                    )}
                  </div>

                  {/* Material Characteristics */}
                  <div>
                    <label className='text-xs font-semibold uppercase tracking-wider text-gold mb-3 block'>Characteristics</label>
                    {availableCharacteristics.length > 0 ? (
                      <div className='flex flex-wrap gap-2'>
                        {availableCharacteristics.map(({ key, label }) => (
                          <button
                            key={key}
                            onClick={() => setCharacteristicFilters((prev) => (prev.includes(key) ? prev.filter((v) => v !== key) : [...prev, key]))}
                            className={`px-2.5 py-1 text-xs border transition-colors ${
                              characteristicFilters.includes(key) ? 'border-gold bg-gold/15 text-gold' : 'border-border text-foreground-muted hover:border-gold/50 hover:text-foreground'
                            }`}
                          >
                            {label}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className='text-xs text-foreground-muted'>No characteristic data yet</p>
                    )}
                  </div>

                  {/* Country of Origin */}
                  <div>
                    <label className='text-xs font-semibold uppercase tracking-wider text-gold mb-3 block'>Country of Origin</label>
                    {uniqueCountries.length > 0 ? (
                      <div className='flex flex-col gap-2'>
                        <label className='flex items-center gap-2 cursor-pointer text-sm text-foreground-muted hover:text-foreground'>
                          <input type='radio' name='country' checked={countryFilter === ''} onChange={() => setCountryFilter('')} className='accent-gold' />
                          All Countries
                        </label>
                        {uniqueCountries.map((c) => (
                          <label key={c} className='flex items-center gap-2 cursor-pointer text-sm text-foreground-muted hover:text-foreground'>
                            <input type='radio' name='country' checked={countryFilter === c} onChange={() => setCountryFilter(c)} className='accent-gold' />
                            {c}
                          </label>
                        ))}
                      </div>
                    ) : (
                      <p className='text-xs text-foreground-muted'>No country data yet</p>
                    )}
                  </div>

                  {/* Material Uses */}
                  <div>
                    <label className='text-xs font-semibold uppercase tracking-wider text-gold mb-3 block'>Material Uses</label>
                    {uniqueCategories.length > 0 ? (
                      <div className='flex flex-wrap gap-2'>
                        {uniqueCategories.map((useCase) => (
                          <button
                            key={useCase}
                            onClick={() => setUseCaseFilters((prev) => (prev.includes(useCase) ? prev.filter((u) => u !== useCase) : [...prev, useCase]))}
                            className={`px-2.5 py-1 text-xs border transition-colors ${
                              useCaseFilters.includes(useCase) ? 'border-gold bg-gold/15 text-gold' : 'border-border text-foreground-muted hover:border-gold/50 hover:text-foreground'
                            }`}
                          >
                            {useCase.replace(/-/g, ' ')}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className='text-xs text-foreground-muted'>No category data yet</p>
                    )}
                  </div>

                  {/* Availability */}
                  <div>
                    <label className='text-xs font-semibold uppercase tracking-wider text-gold mb-3 block'>Availability</label>
                    <div className='flex flex-col gap-2'>
                      {[
                        { value: '', label: 'Any' },
                        { value: 'in_stock', label: 'In Stock' },
                        { value: 'limited', label: 'Limited Stock' },
                        { value: 'by_order', label: 'By Order' },
                      ].map((opt) => (
                        <label key={opt.value} className='flex items-center gap-2 cursor-pointer text-sm text-foreground-muted hover:text-foreground'>
                          <input
                            type='radio'
                            name='availability'
                            checked={filters.availability === opt.value}
                            onChange={() => updateFilter('availability', opt.value as FilterState['availability'])}
                            className='accent-gold'
                          />
                          {opt.label}
                        </label>
                      ))}
                    </div>
                  </div>

                  {/* Price Range */}
                  <div>
                    <label className='text-xs font-semibold uppercase tracking-wider text-gold mb-3 block'>Price Range</label>
                    <div className='flex flex-col gap-2'>
                      <label className='flex items-center gap-2 cursor-pointer text-sm text-foreground-muted hover:text-foreground'>
                        <input type='radio' name='priceRange' checked={priceRangeFilter === ''} onChange={() => setPriceRangeFilter('')} className='accent-gold' />
                        Any Price
                      </label>
                      {priceRanges.map((range) => (
                        <label key={range.key} className='flex items-center gap-2 cursor-pointer text-sm text-foreground-muted hover:text-foreground'>
                          <input type='radio' name='priceRange' checked={priceRangeFilter === range.key} onChange={() => setPriceRangeFilter(range.key)} className='accent-gold' />
                          {range.label}
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Products grid */}
          {loading ? (
            <div className='grid grid-cols-1 min-[680px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6'>
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className={i >= 4 ? 'hidden min-[680px]:block' : ''}>
                  <ProductListingSkeletonCard />
                </div>
              ))}
            </div>
          ) : filteredProducts.length > 0 ? (
            <>
              <motion.div
                className='grid grid-cols-1 min-[680px]:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-6 xl:gap-7'
                variants={{ visible: { transition: { staggerChildren: 0.06 } } }}
                initial='hidden'
                animate='visible'
              >
                {paginatedProducts.map((product, index) => (
                  <motion.div key={product.id} variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0, transition: { duration: 0.35 } } }}>
                    <ProductCard product={product} promotions={promotions} eager={index < 3} />
                  </motion.div>
                ))}
              </motion.div>

              {totalPages > 1 && (
                <div className='mt-8 sm:mt-10 flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-4 border-t border-border pt-5 sm:pt-6'>
                  <p className='text-xs text-foreground-muted'>
                    Page {currentPage} of {totalPages}
                  </p>

                  <div className='flex items-center gap-1.5 sm:gap-2 flex-wrap justify-center'>
                    <button
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      className='px-3 py-2 text-sm border border-border rounded-md text-foreground-muted hover:text-foreground hover:border-gold disabled:opacity-40 disabled:cursor-not-allowed transition-colors'
                    >
                      Previous
                    </button>

                    <div className='flex items-center gap-1 flex-wrap justify-center'>
                      {Array.from({ length: totalPages }).map((_, i) => {
                        const page = i + 1;
                        const active = page === currentPage;
                        if (totalPages > 7 && page !== 1 && page !== totalPages && Math.abs(page - currentPage) > 1) {
                          if (page === currentPage - 2 || page === currentPage + 2) {
                            return (
                              <span key={`ellipsis-${page}`} className='px-1 text-foreground-muted'>
                                ...
                              </span>
                            );
                          }
                          return null;
                        }

                        return (
                          <button
                            key={page}
                            onClick={() => setCurrentPage(page)}
                            className={`min-w-8 h-8 sm:min-w-9 sm:h-9 px-2 text-xs sm:text-sm rounded-md border transition-colors ${
                              active ? 'bg-gold text-white border-gold' : 'border-border text-foreground-muted hover:text-foreground hover:border-gold'
                            }`}
                          >
                            {page}
                          </button>
                        );
                      })}
                    </div>

                    <button
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                      className='px-3 py-2 text-sm border border-border rounded-md text-foreground-muted hover:text-foreground hover:border-gold disabled:opacity-40 disabled:cursor-not-allowed transition-colors'
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className='py-24 text-center border border-border'>
              <p className='font-display text-2xl font-semibold mb-2'>No materials found</p>
              <p className='text-foreground-muted text-sm mb-6'>Try adjusting your filters or browse all materials.</p>
              <button onClick={clearFilters} className='px-6 py-2 border border-gold text-gold hover:bg-gold hover:text-background text-sm font-medium transition-colors'>
                Clear Filters
              </button>
            </div>
          )}
        </div>
      </motion.main>
      <Footer />
      <WhatsAppButton variant='floating' />
    </>
  );
}

export default function CatalogPage() {
  return (
    <Suspense>
      <CatalogContent />
    </Suspense>
  );
}
