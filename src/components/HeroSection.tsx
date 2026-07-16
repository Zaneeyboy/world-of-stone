'use client';

import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { HiArrowRight, HiPhone } from 'react-icons/hi';
import { FaInstagram, FaWhatsapp } from 'react-icons/fa';

const WHATSAPP_NUMBER = process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? '27000000000';
const DIRECT_PHONE_NUMBER = process.env.NEXT_PUBLIC_DIRECT_PHONE_NUMBER ?? WHATSAPP_NUMBER;
const INSTAGRAM_URL = process.env.NEXT_PUBLIC_INSTAGRAM_URL ?? '#';
const POCKETCARD_URL = process.env.NEXT_PUBLIC_POCKETCARD_URL ?? '#';

export default function HeroSection() {
  return (
    <section className='relative min-h-screen flex items-center overflow-hidden pt-12 sm:pt-16 lg:pt-20'>
      {/* Background image with modern overlay */}
      <Image
        src='https://imagedelivery.net/ecdEo-DBm7G7aeUYmdFLBA/ddc0ec99-84aa-4f56-47bc-8dda5d8ea700/w=800'
        alt='Premium stone slab'
        fill
        className='object-cover object-center'
        priority
        sizes='100vw'
        quality={90}
      />

      {/* Sophisticated overlay - clean white to transparent */}
      <div className='absolute inset-0 bg-linear-to-r from-white/95 via-white/80 to-white/40' />
      <div className='absolute inset-0 bg-linear-to-b from-white/30 via-transparent to-white/50' />

      {/* Content */}
      <div className='relative z-10 w-full max-w-7xl mx-auto px-6 lg:px-8 py-16 sm:py-24 lg:py-0 lg:min-h-screen lg:flex lg:items-center'>
        <div className='max-w-3xl'>
          {/* Accent line */}
          <motion.div initial={{ width: 0, opacity: 0 }} animate={{ width: 40, opacity: 1 }} transition={{ duration: 0.6, delay: 0.1 }} className='h-1 bg-gold mb-8 rounded-full' />

          {/* Tagline */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className='text-sm md:text-base font-semibold text-gold uppercase tracking-widest mb-6'
          >
            Premium Natural Stone
          </motion.p>

          {/* Main headline */}
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className='text-5xl md:text-6xl lg:text-7xl font-light text-foreground leading-[1.1] tracking-tight mb-6'
          >
            Transform Your Space With Exceptional Stone
          </motion.h1>

          {/* Subheading */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className='text-lg md:text-xl text-foreground/85 max-w-2xl mb-10 leading-relaxed'
          >
            Curated selection of imported granite, marble, and engineered surfaces for kitchens, bathrooms, and commercial projects across Trinidad & Tobago.
          </motion.p>

          {/* CTA Buttons */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.4 }} className='flex flex-col sm:flex-row gap-4'>
            <Link
              href='/catalog'
              className='inline-flex items-center justify-center gap-2 px-8 py-4 bg-[#c7691f] hover:bg-[#b95f1d] text-white font-semibold rounded-lg transition-all duration-300 shadow-lg hover:shadow-xl'
            >
              Browse Materials
              <HiArrowRight size={18} />
            </Link>
            <Link
              href={`tel:${DIRECT_PHONE_NUMBER.replace(/\D/g, '')}`}
              className='inline-flex items-center justify-center gap-2 px-8 py-4 border-2 border-foreground/25 text-foreground hover:border-foreground/45 hover:bg-white/70 font-semibold rounded-lg transition-all duration-300'
            >
              <HiPhone size={18} />
              Call Directly
            </Link>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.52 }} className='mt-4 flex flex-wrap items-center gap-2'>
            <a
              href={`https://wa.me/${WHATSAPP_NUMBER}`}
              target='_blank'
              rel='noopener noreferrer'
              className='inline-flex items-center gap-2 rounded-full border border-foreground/20 bg-white/70 px-3 py-1.5 text-xs font-medium text-foreground hover:border-gold/55 hover:bg-white transition-colors'
              aria-label='Chat on WhatsApp'
            >
              <FaWhatsapp size={14} color='#25D366' />
              WhatsApp
            </a>

            <a
              href={INSTAGRAM_URL}
              target='_blank'
              rel='noopener noreferrer'
              className='inline-flex items-center gap-2 rounded-full border border-foreground/20 bg-white/70 px-3 py-1.5 text-xs font-medium text-foreground hover:border-gold/55 hover:bg-white transition-colors'
              aria-label='Visit Instagram profile'
            >
              <FaInstagram size={14} />
              Instagram
            </a>

            <a
              href={POCKETCARD_URL}
              target='_blank'
              rel='noopener noreferrer'
              className='inline-flex items-center gap-2 rounded-full border border-foreground/20 bg-white/70 px-3 py-1.5 text-xs font-medium text-foreground hover:border-gold/55 hover:bg-white transition-colors'
              aria-label='Open PocketCard profile'
            >
              <span className='inline-flex h-4 w-4 items-center justify-center rounded bg-gold text-white text-[9px] font-bold'>PC</span>
              PocketCard
            </a>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
