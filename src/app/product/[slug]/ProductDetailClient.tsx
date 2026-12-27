'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { HiChevronLeft, HiChevronRight, HiEye } from 'react-icons/hi';
import type { Product } from '@/types';
import { trackEvent } from '@/lib/track';
import WhatsAppButton from '@/components/WhatsAppButton';
import cfImageLoader from '@/lib/cfImageLoader';
import ProductShareActions from '@/components/product/ProductShareActions';
import ProductConnectSection from '@/components/product/ProductConnectSection';
import { getSiteUrl } from '@/lib/seo/config';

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

const availabilityLabel: Record<Product['availability'], string> = {
  in_stock: 'In Stock',
  limited: 'Limited Stock',
  out_of_stock: 'Out of Stock',
  by_order: 'By Order',
};

const availabilityColor: Record<Product['availability'], string> = {
  in_stock: 'text-emerald-400',
  limited: 'text-amber-400',
  out_of_stock: 'text-red-400',
  by_order: 'text-stone-light',
};

interface ProductDetailClientProps {
  product: Product;
}

export default function ProductDetailClient({ product }: ProductDetailClientProps) {
  const [activeImage, setActiveImage] = useState(0);
  const productImages = Array.isArray(product.images) ? product.images : [];
  const productColorTags = Array.isArray(product.colorTags) ? product.colorTags : [];
  const productUses = Array.isArray(product.categories) ? product.categories : [];

  const shareUrl = typeof window !== 'undefined' ? window.location.href : `${getSiteUrl()}/product/${product.slug}`;
  const shareTitle = `${product.name} | World of Stone`;
  const shareText = `${materialLabel[product.materialType]} - ${product.description.slice(0, 120)}`;

  useEffect(() => {
    trackEvent('product_view', product.id);
  }, [product.id]);

  const prevImage = () => {
    setActiveImage((i) => (i - 1 + productImages.length) % productImages.length);
  };

  const nextImage = () => {
    setActiveImage((i) => (i + 1) % productImages.length);
  };

  const effectivePrice = product.pricePerSqFt ?? product.pricePerSheet ?? product.price;
  const priceUnit = product.pricePerSqFt ? '/sq ft' : product.pricePerSheet ? '/sheet' : (product.priceUnit ?? '');
  const materialTypeText = materialLabel[product.materialType] || 'Other';

  const characteristicEntries = Object.entries(product.characteristics ?? {}).filter(([, enabled]) => Boolean(enabled));
  const hasAnyPrice = typeof product.pricePerSqFt === 'number' || typeof product.pricePerSheet === 'number' || typeof product.price === 'number';
  const formatMoney = (value: number) => `$${value.toLocaleString('en-TT', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const formattedPricePerSqFt = typeof product.pricePerSqFt === 'number' ? `${formatMoney(product.pricePerSqFt)} / sq ft` : 'Not specified';
  const formattedPricePerSheet = typeof product.pricePerSheet === 'number' ? `${formatMoney(product.pricePerSheet)} / sheet` : 'Not specified';
  const sheetLengthMm = product.dimensions?.length;
  const sheetWidthMm = product.dimensions?.width;
  const sheetAreaSqM = sheetLengthMm && sheetWidthMm ? (sheetLengthMm * sheetWidthMm) / 1000000 : undefined;
  const sheetSizeLabel = sheetLengthMm && sheetWidthMm ? `${sheetLengthMm}mm × ${sheetWidthMm}mm` : null;

  const whatsappMessage = [
    `Hi, I'm interested in *${product.name}* (${materialTypeText}).`,
    `Product link: ${shareUrl}`,
    effectivePrice ? `Starting price: TTD ${effectivePrice.toLocaleString()}${priceUnit}` : 'Please share current pricing and availability.',
    '',
    'Can you help with details and a quote?',
  ].join('\n');

  return (
    <motion.main className='min-h-screen pt-24 pb-16 lg:pb-20' initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease: 'easeOut' }}>
      {/* Breadcrumb */}
      <div className='max-w-7xl mx-auto px-6 lg:px-8 py-3'>
        <nav className='flex items-center gap-2 text-xs text-foreground-muted'>
          <Link href='/' className='hover:text-foreground transition-colors'>
            Home
          </Link>
          <span>/</span>
          <Link href='/catalog' className='hover:text-foreground transition-colors'>
            Catalog
          </Link>
          <span>/</span>
          <span className='text-foreground'>{product.name}</span>
        </nav>
      </div>

      <div className='max-w-7xl mx-auto px-6 lg:px-8'>
        <div className='grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-14 items-start'>
          {/* Image Gallery */}
          <div className='md:max-w-[30rem] lg:max-w-130 md:sticky md:top-24 lg:static'>
            {/* Main image */}
            <div className='relative aspect-3/4 md:aspect-[5/6] lg:aspect-3/4 overflow-hidden rounded-2xl bg-surface border border-border mb-3 md:max-h-[32rem] lg:max-h-none'>
              {productImages.length > 0 ? (
                <>
                  <AnimatePresence mode='wait'>
                    <motion.div
                      key={`${product.id}-${activeImage}`}
                      initial={{ opacity: 0, scale: 1.01 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 1.01 }}
                      transition={{ duration: 0.32, ease: 'easeOut' }}
                      className='absolute inset-0'
                    >
                      <Image
                        src={productImages[activeImage]}
                        alt={`${product.name} — image ${activeImage + 1}`}
                        fill
                        loader={cfImageLoader}
                        quality={96}
                        sizes='(max-width: 768px) 100vw, (max-width: 1020px) 46vw, 50vw'
                        className='object-cover'
                        priority
                      />
                    </motion.div>
                  </AnimatePresence>
                  <div className='pointer-events-none absolute inset-0 bg-linear-to-t from-black/30 via-transparent to-transparent' />
                  {productImages.length > 1 && (
                    <>
                      <button
                        onClick={prevImage}
                        className='absolute left-4 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-full bg-black/35 backdrop-blur-md border border-white/20 hover:bg-black/45 hover:border-white/40 text-white flex items-center justify-center transition-all'
                        aria-label='Previous image'
                      >
                        <HiChevronLeft size={20} />
                      </button>
                      <button
                        onClick={nextImage}
                        className='absolute right-4 top-1/2 -translate-y-1/2 z-10 w-11 h-11 rounded-full bg-black/35 backdrop-blur-md border border-white/20 hover:bg-black/45 hover:border-white/40 text-white flex items-center justify-center transition-all'
                        aria-label='Next image'
                      >
                        <HiChevronRight size={20} />
                      </button>
                    </>
                  )}
                </>
              ) : (
                <div className='absolute inset-0 bg-surface-2 stone-texture flex items-center justify-center'>
                  <span className='text-foreground-muted text-xs uppercase tracking-widest'>No images</span>
                </div>
              )}
            </div>

            {/* Thumbnails */}
            {productImages.length > 1 && (
              <div className='flex gap-2.5 overflow-x-auto pb-1'>
                {productImages.map((img, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      setActiveImage(i);
                    }}
                    className={`relative shrink-0 w-20 h-24 rounded-xl border-2 overflow-hidden transition-all duration-200 ${activeImage === i ? 'border-gold shadow-[0_0_0_2px_rgba(199,105,31,0.2)]' : 'border-border hover:border-stone'}`}
                  >
                    <Image src={img} alt={`${product.name} thumbnail ${i + 1}`} fill loader={cfImageLoader} quality={90} sizes='80px' className='object-cover' />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Info */}
          <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5 }} className='flex flex-col gap-5 lg:gap-6'>
            {/* Type + availability */}
            <div className='flex items-center gap-3'>
              <span className='text-xs font-semibold uppercase tracking-widest border border-border px-2 py-1 text-foreground-muted'>{materialLabel[product.materialType]}</span>
              <span className={`text-xs font-medium uppercase tracking-wider ${availabilityColor[product.availability]}`}>● {availabilityLabel[product.availability]}</span>
              {product.viewCount > 0 && (
                <span className='flex items-center gap-1 text-[11px] text-foreground-muted ml-auto'>
                  <HiEye size={12} />
                  {product.viewCount} views
                </span>
              )}
            </div>

            {/* Name */}
            <h1 className='font-display text-3xl md:text-5xl font-semibold leading-tight'>{product.name}</h1>

            <ProductShareActions productId={product.id} title={shareTitle} description={shareText} url={shareUrl} />

            {/* Price */}
            <div className='py-4 border-y border-border'>
              <div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
                <div className='rounded-xl border border-border bg-surface/40 p-4'>
                  <p className='text-[11px] uppercase tracking-wider text-foreground-muted'>Price Per Sq Ft</p>
                  <p className='font-display text-2xl font-bold text-gold mt-1'>{formattedPricePerSqFt}</p>
                  {typeof product.pricePerSqFt === 'number' && <p className='text-xs text-foreground-muted mt-1'>Includes fabrication and installation.</p>}
                </div>
                <div className='rounded-xl border border-border bg-surface/40 p-4'>
                  <p className='text-[11px] uppercase tracking-wider text-foreground-muted'>Price Per Sheet</p>
                  <p className='font-display text-2xl font-bold text-gold mt-1'>{formattedPricePerSheet}</p>
                  <p className='text-xs text-foreground-muted mt-1'>
                    {sheetSizeLabel ? `Sheet Size: ${sheetSizeLabel}` : 'Sheet size not specified'}
                    {typeof sheetAreaSqM === 'number' ? ` (${sheetAreaSqM.toFixed(2)} m²)` : ''}
                  </p>
                </div>
                {!hasAnyPrice && <p className='sm:col-span-2 text-xs text-red-300'>Price data is missing for this product record.</p>}
              </div>
            </div>

            {/* Description */}
            <div>
              <h3 className='text-xs font-semibold uppercase tracking-widest text-gold mb-2'>Description</h3>
              <p className='text-foreground-muted text-sm leading-relaxed'>{product.description || 'No description provided.'}</p>
            </div>

            {/* Color */}
            <div className='max-w-md rounded-2xl border border-border bg-[linear-gradient(180deg,rgba(255,255,255,0.96),rgba(246,242,234,0.9))] p-4 sm:p-5 shadow-[0_8px_24px_rgba(16,24,40,0.06)]'>
              <div className='flex items-center justify-between gap-3'>
                <p className='text-[11px] uppercase tracking-[0.16em] text-foreground-muted'>Color Profile</p>
                <span className='inline-flex h-2.5 w-2.5 rounded-full bg-gold/80' aria-hidden='true' />
              </div>
              <p className='mt-2 text-base font-semibold text-foreground'>{product.color || 'Not specified'}</p>
              <div className='flex flex-wrap gap-2 mt-3'>
                {productColorTags.length > 0 ? (
                  productColorTags.map((tag) => (
                    <span key={tag} className='text-xs bg-white/90 border border-border text-foreground-muted px-2.5 py-1 rounded-full'>
                      {tag}
                    </span>
                  ))
                ) : (
                  <span className='text-xs bg-white/90 border border-border text-foreground-muted px-2.5 py-1 rounded-full'>No color tags</span>
                )}
              </div>
            </div>

            <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
              <div className='border border-border bg-surface-2 p-3 rounded-xl'>
                <p className='text-[11px] uppercase tracking-wider text-foreground-muted'>Material Type</p>
                <p className='text-sm mt-1'>{materialTypeText}</p>
              </div>
              {(product.origin || product.countryOfOrigin) && (
                <div className='border border-border bg-surface-2 p-3 rounded-xl'>
                  <p className='text-[11px] uppercase tracking-wider text-foreground-muted'>Origin</p>
                  <p className='text-sm mt-1'>{product.origin || product.countryOfOrigin}</p>
                </div>
              )}
              {product.finish && (
                <div className='border border-border bg-surface-2 p-3 rounded-xl'>
                  <p className='text-[11px] uppercase tracking-wider text-foreground-muted'>Finish</p>
                  <p className='text-sm mt-1 capitalize'>{product.finish}</p>
                </div>
              )}
              {product.dimensions?.thickness && (
                <div className='border border-border bg-surface-2 p-3 rounded-xl'>
                  <p className='text-[11px] uppercase tracking-wider text-foreground-muted'>Thickness</p>
                  <p className='text-sm mt-1'>{product.dimensions.thickness} mm</p>
                </div>
              )}
              {sheetSizeLabel && (
                <div className='border border-border bg-surface-2 p-3 rounded-xl'>
                  <p className='text-[11px] uppercase tracking-wider text-foreground-muted'>Sheet Dimensions</p>
                  <p className='text-sm mt-1'>{sheetSizeLabel}</p>
                </div>
              )}
              {product.availabilityDetails?.quantity !== undefined && (
                <div className='border border-border bg-surface-2 p-3 rounded-xl'>
                  <p className='text-[11px] uppercase tracking-wider text-foreground-muted'>In Stock Quantity</p>
                  <p className='text-sm mt-1'>{product.availabilityDetails.quantity}</p>
                </div>
              )}
            </div>

            <div>
              <h3 className='text-xs font-semibold uppercase tracking-widest text-gold mb-3'>Material Characteristics</h3>
              {characteristicEntries.length > 0 ? (
                <div className='flex flex-wrap gap-2'>
                  {characteristicEntries.map(([key]) => (
                    <span key={key} className='px-3 py-1 border border-border text-xs text-foreground-muted capitalize'>
                      {key.replace(/([A-Z])/g, ' $1').trim()}
                    </span>
                  ))}
                </div>
              ) : (
                <p className='text-xs text-foreground-muted'>No material characteristics listed.</p>
              )}
            </div>

            <div>
              <h3 className='text-xs font-semibold uppercase tracking-widest text-gold mb-3'>Uses</h3>
              {productUses.length > 0 ? (
                <div className='flex flex-wrap gap-2'>
                  {productUses.map((use) => (
                    <span key={use} className='px-3 py-1 border border-border text-xs text-foreground-muted capitalize'>
                      {use.replace(/-/g, ' ')}
                    </span>
                  ))}
                </div>
              ) : (
                <p className='text-xs text-foreground-muted'>No uses listed for this product yet.</p>
              )}
            </div>

            <div>
              <h3 className='text-xs font-semibold uppercase tracking-widest text-gold mb-2'>Care Instructions</h3>
              <p className='text-sm text-foreground-muted leading-relaxed whitespace-pre-line'>
                {product.maintenanceNotes || 'Wipe with a soft cloth and pH-neutral cleaner. Avoid acidic or abrasive chemicals.'}
              </p>
            </div>

            {/* CTAs */}
            <div className='pt-4 border-t border-border flex flex-col sm:flex-row gap-4'>
              <WhatsAppButton variant='cta' productId={product.id} productName={product.name} productSlug={product.slug} label='Request Details on WhatsApp' message={whatsappMessage} />
              <Link
                href={`/?product=${encodeURIComponent(product.slug || product.id)}&measure=1#quick-quote`}
                className='inline-flex items-center justify-center gap-2 rounded-lg border border-gold px-6 py-3 text-sm font-semibold text-gold hover:bg-gold hover:text-white transition-colors'
              >
                Book a free measure
              </Link>
            </div>
          </motion.div>
        </div>

        <ProductConnectSection productName={product.name} materialTypeLabel={materialTypeText} />
      </div>
    </motion.main>
  );
}
