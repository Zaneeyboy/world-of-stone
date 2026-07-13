'use client';

import { useState, useCallback, useMemo } from 'react';
import { Product, MaterialType, ProductFinish, MaterialCharacteristics } from '@/types';
import { HiChevronDown, HiX } from 'react-icons/hi';
import { trackEvent } from '@/lib/firestore';

const MATERIAL_TYPES: { value: MaterialType; label: string }[] = [
  { value: 'granite', label: 'Granite' },
  { value: 'marble', label: 'Marble' },
  { value: 'quartz', label: 'Quartz' },
  { value: 'quartzite', label: 'Quartzite' },
  { value: 'limestone', label: 'Limestone' },
  { value: 'travertine', label: 'Travertine' },
  { value: 'sandstone', label: 'Sandstone' },
  { value: 'slate', label: 'Slate' },
  { value: 'onyx', label: 'Onyx' },
  { value: 'coral_stone', label: 'Coral Stone' },
  { value: 'flagstone', label: 'Flagstone' },
  { value: 'other', label: 'Other' },
];

const FINISHES: { value: ProductFinish; label: string }[] = [
  { value: 'polished', label: 'Polished (High Gloss)' },
  { value: 'honed', label: 'Honed (Matte)' },
  { value: 'brushed', label: 'Brushed (Textured)' },
  { value: 'flamed', label: 'Flamed (Rough)' },
  { value: 'riven', label: 'Riven (Split Face)' },
  { value: 'other', label: 'Other' },
];

const CHARACTERISTICS: { key: keyof MaterialCharacteristics; label: string }[] = [
  { key: 'veining', label: '🌊 Veining' },
  { key: 'speckled', label: '✨ Speckled' },
  { key: 'glassParticles', label: '💎 Glass Particles' },
  { key: 'crystalFilled', label: '🔮 Crystal Filled' },
  { key: 'porous', label: '🧽 Porous' },
  { key: 'fossils', label: '🦴 Fossils' },
  { key: 'layered', label: '📚 Layered' },
  { key: 'variegated', label: '🎨 Variegated' },
  { key: 'translucent', label: '💡 Translucent' },
  { key: 'metallic', label: '⚡ Metallic' },
];

export interface ProductAdvancedSearchFilters {
  materialTypes: MaterialType[];
  finishes: ProductFinish[];
  characteristics: (keyof MaterialCharacteristics)[];
  minPrice: number | null;
  maxPrice: number | null;
  colorKeyword: string;
}

interface ProductAdvancedSearchProps {
  products: Product[];
  onFiltersChange?: (filters: ProductAdvancedSearchFilters, results: Product[]) => void;
  initialFilters?: Partial<ProductAdvancedSearchFilters>;
  displayResults?: boolean;
}

export function ProductAdvancedSearch({ products, onFiltersChange, initialFilters = {}, displayResults = true }: ProductAdvancedSearchProps) {
  const [filters, setFilters] = useState<ProductAdvancedSearchFilters>({
    materialTypes: initialFilters.materialTypes ?? [],
    finishes: initialFilters.finishes ?? [],
    characteristics: initialFilters.characteristics ?? [],
    minPrice: initialFilters.minPrice ?? null,
    maxPrice: initialFilters.maxPrice ?? null,
    colorKeyword: initialFilters.colorKeyword ?? '',
  });

  const [expandedSections, setExpandedSections] = useState({
    materials: true,
    finishes: true,
    characteristics: true,
    price: true,
    color: false,
  });

  // Filter products based on criteria
  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      // Material type filter
      if (filters.materialTypes.length > 0 && !filters.materialTypes.includes(product.materialType)) {
        return false;
      }

      // Finish filter
      if (filters.finishes.length > 0 && (!product.finish || !filters.finishes.includes(product.finish))) {
        return false;
      }

      // Characteristics filter (must match ALL selected characteristics)
      if (filters.characteristics.length > 0) {
        const hasAllCharacteristics = filters.characteristics.every((char) => product.characteristics?.[char]);
        if (!hasAllCharacteristics) return false;
      }

      // Price filter
      const productPrice = product.pricePerSqFt ?? product.price ?? 0;
      if (filters.minPrice !== null && productPrice < filters.minPrice) {
        return false;
      }
      if (filters.maxPrice !== null && productPrice > filters.maxPrice) {
        return false;
      }

      // Color keyword filter
      if (filters.colorKeyword) {
        const keyword = filters.colorKeyword.toLowerCase();
        const matchesColor = product.color.toLowerCase().includes(keyword);
        const matchesTags = product.colorTags.some((tag) => tag.toLowerCase().includes(keyword));
        if (!matchesColor && !matchesTags) return false;
      }

      return true;
    });
  }, [products, filters]);

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  const updateFilters = useCallback(
    (newFilters: Partial<ProductAdvancedSearchFilters>) => {
      const updated = { ...filters, ...newFilters };
      setFilters(updated);
      if (onFiltersChange) {
        onFiltersChange(updated, filteredProducts);
      }
    },
    [filters, onFiltersChange, filteredProducts],
  );

  const toggleMaterial = (material: MaterialType) => {
    updateFilters({
      materialTypes: filters.materialTypes.includes(material) ? filters.materialTypes.filter((m) => m !== material) : [...filters.materialTypes, material],
    });
  };

  const toggleFinish = (finish: ProductFinish) => {
    updateFilters({
      finishes: filters.finishes.includes(finish) ? filters.finishes.filter((f) => f !== finish) : [...filters.finishes, finish],
    });
  };

  const toggleCharacteristic = (char: keyof MaterialCharacteristics) => {
    updateFilters({
      characteristics: filters.characteristics.includes(char) ? filters.characteristics.filter((c) => c !== char) : [...filters.characteristics, char],
    });
  };

  const clearAllFilters = () => {
    setFilters({
      materialTypes: [],
      finishes: [],
      characteristics: [],
      minPrice: null,
      maxPrice: null,
      colorKeyword: '',
    });
  };

  const hasActiveFilters =
    filters.materialTypes.length > 0 || filters.finishes.length > 0 || filters.characteristics.length > 0 || filters.minPrice !== null || filters.maxPrice !== null || filters.colorKeyword !== '';

  return (
    <div className='space-y-6'>
      {/* Filter Panel */}
      <div className='bg-white rounded-lg border border-slate-200 shadow-sm p-6'>
        <div className='flex items-center justify-between mb-6'>
          <h2 className='text-xl font-semibold text-slate-900'>Search & Filter</h2>
          {hasActiveFilters && (
            <button onClick={clearAllFilters} className='text-sm text-cyan-600 hover:text-cyan-700 font-medium flex items-center gap-1'>
              <HiX size={16} />
              Clear All
            </button>
          )}
        </div>

        <div className='space-y-5'>
          {/* Material Types */}
          <div className='border border-slate-200 rounded-lg overflow-hidden'>
            <button onClick={() => toggleSection('materials')} className='w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors'>
              <h3 className='font-semibold text-slate-900'>Material Type</h3>
              <HiChevronDown size={18} className={`transition-transform ${expandedSections.materials ? '' : '-rotate-90'}`} />
            </button>
            {expandedSections.materials && (
              <div className='border-t border-slate-200 p-4 bg-slate-50 space-y-2'>
                {MATERIAL_TYPES.map(({ value, label }) => (
                  <label key={value} className='flex items-center gap-3 cursor-pointer'>
                    <input type='checkbox' checked={filters.materialTypes.includes(value)} onChange={() => toggleMaterial(value)} className='accent-cyan-600 rounded' />
                    <span className='text-sm text-slate-700'>{label}</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          {/* Finishes */}
          <div className='border border-slate-200 rounded-lg overflow-hidden'>
            <button onClick={() => toggleSection('finishes')} className='w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors'>
              <h3 className='font-semibold text-slate-900'>Surface Finish</h3>
              <HiChevronDown size={18} className={`transition-transform ${expandedSections.finishes ? '' : '-rotate-90'}`} />
            </button>
            {expandedSections.finishes && (
              <div className='border-t border-slate-200 p-4 bg-slate-50 space-y-2'>
                {FINISHES.map(({ value, label }) => (
                  <label key={value} className='flex items-center gap-3 cursor-pointer'>
                    <input type='checkbox' checked={filters.finishes.includes(value)} onChange={() => toggleFinish(value)} className='accent-cyan-600 rounded' />
                    <span className='text-sm text-slate-700'>{label}</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          {/* Material Characteristics */}
          <div className='border border-slate-200 rounded-lg overflow-hidden'>
            <button onClick={() => toggleSection('characteristics')} className='w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors'>
              <h3 className='font-semibold text-slate-900'>Surface Characteristics</h3>
              {filters.characteristics.length > 0 && <span className='text-xs font-semibold bg-cyan-100 text-cyan-700 px-2 py-1 rounded-full'>{filters.characteristics.length}</span>}
              <HiChevronDown size={18} className={`transition-transform ${expandedSections.characteristics ? '' : '-rotate-90'}`} />
            </button>
            {expandedSections.characteristics && (
              <div className='border-t border-slate-200 p-4 bg-slate-50 grid grid-cols-1 sm:grid-cols-2 gap-3'>
                {CHARACTERISTICS.map(({ key, label }) => (
                  <label key={key} className='flex items-center gap-3 cursor-pointer'>
                    <input type='checkbox' checked={filters.characteristics.includes(key)} onChange={() => toggleCharacteristic(key)} className='accent-cyan-600 rounded' />
                    <span className='text-sm text-slate-700'>{label}</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          {/* Price Range */}
          <div className='border border-slate-200 rounded-lg overflow-hidden'>
            <button onClick={() => toggleSection('price')} className='w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors'>
              <h3 className='font-semibold text-slate-900'>Price Range (TTD/sq ft)</h3>
              <HiChevronDown size={18} className={`transition-transform ${expandedSections.price ? '' : '-rotate-90'}`} />
            </button>
            {expandedSections.price && (
              <div className='border-t border-slate-200 p-4 bg-slate-50 space-y-3'>
                <div>
                  <label className='block text-sm font-medium text-slate-700 mb-1'>Minimum Price</label>
                  <input
                    type='number'
                    value={filters.minPrice ?? ''}
                    onChange={(e) => updateFilters({ minPrice: e.target.value ? parseInt(e.target.value) : null })}
                    placeholder='0'
                    className='w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-cyan-500 outline-none'
                  />
                </div>
                <div>
                  <label className='block text-sm font-medium text-slate-700 mb-1'>Maximum Price</label>
                  <input
                    type='number'
                    value={filters.maxPrice ?? ''}
                    onChange={(e) => updateFilters({ maxPrice: e.target.value ? parseInt(e.target.value) : null })}
                    placeholder='5000'
                    className='w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-cyan-500 outline-none'
                  />
                </div>
              </div>
            )}
          </div>

          {/* Color Keyword */}
          <div className='border border-slate-200 rounded-lg overflow-hidden'>
            <button onClick={() => toggleSection('color')} className='w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors'>
              <h3 className='font-semibold text-slate-900'>Color Keyword</h3>
              <HiChevronDown size={18} className={`transition-transform ${expandedSections.color ? '' : '-rotate-90'}`} />
            </button>
            {expandedSections.color && (
              <div className='border-t border-slate-200 p-4 bg-slate-50'>
                <input
                  type='text'
                  value={filters.colorKeyword}
                  onChange={(e) => updateFilters({ colorKeyword: e.target.value })}
                  placeholder='e.g., black, gold, veined, speckled...'
                  className='w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-cyan-500 outline-none text-sm'
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Results */}
      {displayResults && (
        <div>
          <h3 className='text-lg font-semibold text-slate-900 mb-4'>
            Results <span className='text-slate-500'>({filteredProducts.length})</span>
          </h3>
          {filteredProducts.length === 0 ? (
            <div className='bg-slate-50 rounded-lg border border-slate-200 p-8 text-center'>
              <p className='text-slate-600'>No materials match your criteria. Try adjusting your filters.</p>
            </div>
          ) : (
            <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'>
              {filteredProducts.map((product) => (
                <div key={product.id} className='bg-white rounded-lg border border-slate-200 overflow-hidden hover:shadow-lg transition-shadow'>
                  {product.images.length > 0 && (
                    <div className='aspect-video bg-slate-100 overflow-hidden'>
                      <img src={product.images[0]} alt={product.name} className='w-full h-full object-cover hover:scale-105 transition-transform' />
                    </div>
                  )}
                  <div className='p-4'>
                    <h4 className='font-semibold text-slate-900 mb-1'>{product.name}</h4>
                    <p className='text-sm text-slate-600 mb-3'>{product.color}</p>
                    <div className='flex items-center justify-between'>
                      {product.pricePerSqFt && <span className='font-bold text-cyan-600'>TTD {product.pricePerSqFt}/sq ft</span>}
                      <a
                        onClick={() => trackEvent('product_click', product.id, { source: 'advanced-search' })}
                        href={`/product/${typeof product.slug === 'string' && product.slug.trim().length > 0 && product.slug !== 'undefined' && product.slug !== 'null' ? product.slug : product.id}`}
                        className='text-sm text-cyan-600 hover:text-cyan-700 font-medium'
                      >
                        View →
                      </a>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
