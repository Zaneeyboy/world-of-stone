'use client';

import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { HiArrowRight, HiCheckCircle } from 'react-icons/hi';
import { YEARS_IN_BUSINESS } from '@/lib/siteFacts';

const pillars = [
  {
    title: 'Premium Global Sourcing',
    desc: 'Curated selection from the finest quarries in Brazil, Italy, Spain, and India. Every slab meets our exacting quality standards.',
  },
  {
    title: 'Expert Fabrication',
    desc: 'Precision cutting and finishing by master craftsmen with decades of combined experience and attention to detail.',
  },
  {
    title: 'Professional Installation',
    desc: 'Our certified installation teams bring expertise and precision to every residential and commercial project.',
  },
];

export default function AboutSection() {
  return (
    <section className='py-32 md:py-40 px-6 lg:px-8 bg-surface overflow-hidden'>
      <div className='max-w-7xl mx-auto'>
        <div className='grid grid-cols-1 lg:grid-cols-2 gap-16 lg:gap-32 items-center'>
          {/* Left — Content */}
          <motion.div initial={{ opacity: 0, x: -40 }} whileInView={{ opacity: 1, x: 0 }} transition={{ duration: 0.7 }} viewport={{ once: true }}>
            <div className='inline-flex items-center gap-3 mb-6'>
              <div className='w-2 h-2 rounded-full bg-gold' />
              <span className='text-xs font-semibold tracking-widest uppercase text-stone'>About Us</span>
            </div>

            <h2 className='text-4xl md:text-5xl lg:text-6xl font-light text-foreground leading-[1.15] mb-8'>Premium Stone, Premium Craftsmanship</h2>

            <p className='text-lg text-foreground-muted leading-relaxed mb-8'>
              World of Stone has been serving discerning clients across Trinidad & Tobago{YEARS_IN_BUSINESS ? ` for ${YEARS_IN_BUSINESS} years` : ''}. We specialize in sourcing, fabricating, and installing premium natural and engineered stone
              for residential and commercial projects.
            </p>

            <p className='text-lg text-foreground-muted leading-relaxed mb-12'>
              Every project reflects our commitment to excellence — from personalized consultations to expert installation, we ensure your vision becomes reality.
            </p>

            {/* Features */}
            <div className='space-y-4 mb-12'>
              {pillars.map((pillar, idx) => (
                <motion.div
                  key={idx}
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: idx * 0.1 }}
                  viewport={{ once: true }}
                  className='flex gap-4'
                >
                  <HiCheckCircle size={24} className='text-gold shrink-0 mt-1' />
                  <div>
                    <h3 className='font-semibold text-foreground mb-1'>{pillar.title}</h3>
                    <p className='text-foreground-muted'>{pillar.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>

            <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.3 }} viewport={{ once: true }}>
              <Link
                href='/projects'
                className='inline-flex items-center gap-2 px-8 py-4 bg-gold hover:bg-gold-light text-white font-semibold rounded-lg transition-all duration-300 shadow-md hover:shadow-lg'
              >
                View Our Projects
                <HiArrowRight size={18} />
              </Link>
            </motion.div>
          </motion.div>

          {/* Right — Image showcase */}
          <motion.div
            initial={{ opacity: 0, x: 40 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7 }}
            viewport={{ once: true }}
            className='relative h-112 md:h-168 bg-linear-to-br from-stone-light to-stone rounded-2xl overflow-hidden shadow-2xl'
          >
            <Image
              src='https://imagedelivery.net/ecdEo-DBm7G7aeUYmdFLBA/5c6edc12-e764-4174-df2d-2a5ce4f4ab00/w=800'
              alt='Modern kitchen with premium stone countertop installation'
              fill
              className='object-cover object-center'
              sizes='(max-width: 1024px) 100vw, 50vw'
              quality={90}
            />
            <div className='absolute inset-0 bg-linear-to-t from-black/90 via-black/50 via-38% to-transparent' />
            <div className='absolute inset-x-0 bottom-0 p-6 md:p-8'>
              <p className='text-[11px] font-semibold tracking-[0.2em] uppercase text-gold mb-2'>Craftsmanship In Every Detail</p>
              <p className='text-white/90 text-sm md:text-base leading-relaxed max-w-md'>
                From consultation to final polish, we shape each installation to elevate how your space looks, feels, and performs.
              </p>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
