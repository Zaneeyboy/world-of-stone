'use client';

import Link from 'next/link';
import { HiArrowRight } from 'react-icons/hi';
import type { Product } from '@/types';
import ProductCard from './ProductCard';
import { motion } from 'framer-motion';

interface FeaturedMaterialsProps {
  products: Product[];
}

export default function FeaturedMaterials({ products }: FeaturedMaterialsProps) {
  return (
    <section className='py-32 px-6 lg:px-8 bg-surface-2'>
      <div className='max-w-7xl mx-auto'>
        {/* Header */}
        <div className='mb-20'>
          <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} viewport={{ once: true }} className='mb-6'>
            <div className='inline-flex items-center gap-3 mb-4'>
              <div className='w-2 h-2 rounded-full bg-gold' />
              <span className='text-xs font-semibold tracking-widest uppercase text-stone'>Curated Selection</span>
            </div>
            <h2 className='text-4xl md:text-5xl lg:text-6xl font-light text-foreground leading-[1.15]'>Featured Stone Materials</h2>
          </motion.div>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            viewport={{ once: true }}
            className='text-lg text-foreground-muted max-w-2xl'
          >
            Handpicked imported stones curated for quality, aesthetics, and durability in every application.
          </motion.p>
        </div>

        {/* Grid */}
        {products.length > 0 ? (
          <motion.div
            className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8'
            variants={{ visible: { transition: { staggerChildren: 0.1 } } }}
            initial='hidden'
            whileInView='visible'
            viewport={{ once: true, margin: '-80px' }}
          >
            {products.map((product) => (
              <motion.div key={product.id} variants={{ hidden: { opacity: 0, y: 40 }, visible: { opacity: 1, y: 0, transition: { duration: 0.6, ease: 'easeOut' } } }}>
                <ProductCard product={product} />
              </motion.div>
            ))}
          </motion.div>
        ) : (
          <div className='py-24 text-center'>
            <p className='text-foreground-muted text-lg'>Featured materials coming soon.</p>
          </div>
        )}

        {/* CTA */}
        {products.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.3 }} viewport={{ once: true }} className='flex justify-center mt-16'>
            <Link href='/catalog' className='inline-flex items-center gap-3 px-8 py-4 text-foreground font-semibold hover:text-gold transition-colors duration-300'>
              Explore Full Catalog
              <HiArrowRight size={20} />
            </Link>
          </motion.div>
        )}
      </div>
    </section>
  );
}
