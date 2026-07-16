import Link from 'next/link';
import Image from 'next/image';
import type { Product, Promotion } from '@/types';
import { motion } from 'framer-motion';
import cfImageLoader from '@/lib/cfImageLoader';
import { trackEvent } from '@/lib/firestore';

const availabilityLabel: Record<Product['availability'], string> = {
  in_stock: 'In Stock',
  limited: 'Limited Stock',
  out_of_stock: 'Out of Stock',
  by_order: 'By Order',
};

const availabilityColor: Record<Product['availability'], string> = {
  in_stock: 'text-emerald-400 border-emerald-800',
  limited: 'text-amber-400 border-amber-800',
  out_of_stock: 'text-red-400 border-red-900',
  by_order: 'text-stone border-border',
};

const materialLabel: Record<Product['materialType'], string> = {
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

interface ProductCardProps {
  product: Product;
  promotions?: Promotion[];
  eager?: boolean;
}

export default function ProductCard({ product, promotions = [], eager = false }: ProductCardProps) {
  const hasValidSlug = typeof product.slug === 'string' && product.slug.trim().length > 0 && product.slug !== 'undefined' && product.slug !== 'null';
  const productPath = `/product/${hasValidSlug ? product.slug : product.id}`;

  const matchingDiscountPromotions = promotions
    .filter((promotion) => promotion.active && promotion.discountType && typeof promotion.discountValue === 'number' && promotion.discountValue > 0)
    .filter((promotion) => {
      const productMatch = (promotion.productIds ?? []).length > 0 ? (promotion.productIds ?? []).includes(product.id) : true;
      const materialMatch = (promotion.targetMaterialTypes ?? []).length > 0 ? (promotion.targetMaterialTypes ?? []).includes(product.materialType) : true;
      return productMatch && materialMatch;
    });

  const hasPromo = matchingDiscountPromotions.length > 0;
  const primaryImage = product.images[0];
  const hasKnownBrokenUnsplash = primaryImage?.includes('photo-1558618047-3c8c76aa7a84') ?? false;
  const safeImage = hasKnownBrokenUnsplash ? undefined : primaryImage;

  const hasSqFtPrice = typeof product.pricePerSqFt === 'number' && product.pricePerSqFt > 0;
  const hasSheetPrice = typeof product.pricePerSheet === 'number' && product.pricePerSheet > 0;
  const hasFallbackPrice = typeof product.price === 'number' && product.price > 0;

  let primaryPrice: string | null = null;
  let basePrice = 0;
  let priceUnitLabel: 'sq ft' | 'sheet' | 'unit' | null = null;

  if (hasSqFtPrice) {
    basePrice = product.pricePerSqFt!;
    priceUnitLabel = 'sq ft';
    primaryPrice = `Starting from TTD ${basePrice.toLocaleString()}/sq ft`;
  } else if (hasSheetPrice) {
    basePrice = product.pricePerSheet!;
    priceUnitLabel = 'sheet';
    primaryPrice = `Starting from TTD ${basePrice.toLocaleString()}/sheet`;
  } else if (hasFallbackPrice) {
    basePrice = product.price!;
    priceUnitLabel = 'unit';
    primaryPrice = product.priceUnit ? `Starting from TTD ${basePrice.toLocaleString()} ${product.priceUnit}` : `Starting from TTD ${basePrice.toLocaleString()}`;
  }

  const cardPricingMode: 'sqft' | 'sheet' | 'unit' | 'any' = hasSqFtPrice ? 'sqft' : hasSheetPrice ? 'sheet' : hasFallbackPrice ? 'unit' : 'any';

  const bestPromotion = matchingDiscountPromotions
    .map((promotion) => {
      const modeMatch = (promotion.targetPricingModes ?? []).length === 0 || (promotion.targetPricingModes ?? []).includes('any') || (promotion.targetPricingModes ?? []).includes(cardPricingMode);

      if (!modeMatch) {
        return { promotion, discountAmount: 0 };
      }

      if (!basePrice || !promotion.discountType || typeof promotion.discountValue !== 'number') {
        return { promotion, discountAmount: 0 };
      }

      if (promotion.discountType === 'percent') {
        const pct = Math.max(0, Math.min(100, promotion.discountValue));
        return { promotion, discountAmount: (basePrice * pct) / 100 };
      }

      return { promotion, discountAmount: Math.max(0, Math.min(basePrice, promotion.discountValue)) };
    })
    .sort((a, b) => b.discountAmount - a.discountAmount)[0];

  const discountAmount = bestPromotion?.discountAmount ?? 0;
  const discountedPrice = Math.max(0, basePrice - discountAmount);
  const hasDiscountedPrice = basePrice > 0 && discountAmount > 0;

  const savingsLabel =
    hasDiscountedPrice && bestPromotion?.promotion.discountType === 'percent'
      ? `Save ${Math.round(bestPromotion.promotion.discountValue ?? 0)}%`
      : hasDiscountedPrice
        ? `Save TTD ${discountAmount.toLocaleString('en-TT', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`
        : null;

  return (
    <Link href={productPath} className='block' onClick={() => trackEvent('product_click', product.id, { source: 'product-card' })}>
      <motion.article
        className='group relative overflow-hidden rounded-xl border border-border bg-surface'
        whileHover={{ y: -5, boxShadow: '0 22px 44px rgba(0,0,0,0.16)', borderColor: 'rgba(199,105,31,0.34)' }}
        transition={{ duration: 0.2 }}
      >
        <div className='relative aspect-4/5.5 overflow-hidden bg-surface-2'>
          {safeImage ? (
            <motion.div className='relative h-full w-full transform-gpu'>
              <Image
                src={safeImage}
                alt={product.name}
                fill
                loader={cfImageLoader}
                quality={96}
                loading={eager ? 'eager' : 'lazy'}
                priority={eager}
                sizes='(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 33vw'
                className='object-cover [image-rendering:auto]'
              />
              <div className='pointer-events-none absolute inset-0 bg-linear-to-t from-black/72 via-black/24 to-transparent' />
            </motion.div>
          ) : (
            <div className='absolute inset-0 flex items-center justify-center bg-surface-2 stone-texture'>
              <span className='text-xs uppercase tracking-widest text-foreground-muted'>No image</span>
            </div>
          )}

          <div className='absolute right-3 top-3 z-10 flex flex-col items-end gap-1.5'>
            {(hasDiscountedPrice && savingsLabel) || product.featured ? (
              <span className='rounded-full bg-black/40 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white/95 backdrop-blur-sm'>
                {hasDiscountedPrice && savingsLabel ? savingsLabel : 'Featured'}
              </span>
            ) : null}
            <span className={`rounded-full border px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider bg-black/40 backdrop-blur-sm ${availabilityColor[product.availability]}`}>
              {availabilityLabel[product.availability]}
            </span>
          </div>

          <div className='absolute inset-x-0 bottom-0 z-10 p-3 sm:p-4'>
            <div className='flex flex-col gap-1.5 min-[360px]:flex-row min-[360px]:items-end min-[360px]:justify-between min-[360px]:gap-3'>
              <div>
                <p className='text-[11px] uppercase tracking-[0.18em] text-white/85'>{materialLabel[product.materialType]}</p>
                <h3 className='mt-1 font-display text-lg sm:text-xl font-semibold leading-tight text-white'>{product.name}</h3>
              </div>
              {primaryPrice && (
                <div className='text-left min-[360px]:text-right'>
                  {hasDiscountedPrice ? (
                    <>
                      <p className='text-[10px] sm:text-[11px] text-white/80 line-through'>
                        TTD {basePrice.toLocaleString('en-TT')} {priceUnitLabel ? `/${priceUnitLabel}` : ''}
                      </p>
                      <p className='text-[11px] sm:text-xs font-semibold text-emerald-200'>
                        TTD {discountedPrice.toLocaleString('en-TT')} {priceUnitLabel ? `/${priceUnitLabel}` : ''}
                      </p>
                    </>
                  ) : (
                    <p className='text-[11px] sm:text-xs font-semibold text-white/95'>{primaryPrice}</p>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </motion.article>
    </Link>
  );
}
