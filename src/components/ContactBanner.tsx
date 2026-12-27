'use client';

import Link from 'next/link';
import { FaWhatsapp } from 'react-icons/fa';
import { HiLocationMarker, HiPhone } from 'react-icons/hi';
import { motion } from 'framer-motion';

import { WHATSAPP_NUMBER } from '@/lib/contact';
const DIRECT_PHONE_NUMBER = process.env.NEXT_PUBLIC_DIRECT_PHONE_NUMBER ?? WHATSAPP_NUMBER;

export default function ContactBanner() {
  return (
    <section className='relative py-32 md:py-48 px-6 lg:px-8 bg-linear-to-b from-surface-2 to-surface overflow-hidden'>
      {/* Subtle background accent */}
      <div className='absolute inset-0 flex items-center justify-center pointer-events-none'>
        <div className='w-200 h-100 bg-gold/5 rounded-full blur-3xl' />
      </div>

      <div className='relative max-w-4xl mx-auto text-center'>
        <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }} viewport={{ once: true }}>
          <div className='inline-flex items-center gap-3 mb-8'>
            <div className='w-2 h-2 rounded-full bg-gold' />
            <span className='text-xs font-semibold tracking-widest uppercase text-stone'>Come and see</span>
          </div>

          <h2 className='text-4xl md:text-5xl lg:text-6xl font-light text-foreground leading-[1.15] mb-6'>Your stone is waiting in Cunupia</h2>

          <p className='text-lg text-foreground-muted max-w-2xl mx-auto leading-relaxed mb-12'>
            Visit the showroom to pick your slab in person, or send us a WhatsApp with your measurements and we&rsquo;ll have options ready when you arrive.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2 }}
          viewport={{ once: true }}
          className='flex flex-col sm:flex-row items-center justify-center gap-4'
        >
          <a
            href={`tel:${DIRECT_PHONE_NUMBER.replace(/\D/g, '')}`}
            className='inline-flex items-center gap-2 px-10 py-4 bg-[#c7691f] hover:bg-[#b95f1d] text-white font-semibold rounded-lg transition-all duration-300 shadow-md hover:shadow-lg'
          >
            <HiPhone size={20} />
            Call Now
          </a>
          <Link
            href='/visit'
            className='inline-flex items-center gap-2 px-10 py-4 border-2 border-foreground/20 hover:border-foreground/40 text-foreground font-semibold rounded-lg transition-colors duration-300'
          >
            <HiLocationMarker size={20} />
            Plan a visit
          </Link>
          <div className='relative'>
            <motion.a
              href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent("Hi, I'd like to come in to the showroom to see some stone. When is a good time?")}`}
              target='_blank'
              rel='noopener noreferrer'
              className='relative inline-flex items-center gap-2 px-10 py-4 bg-[#25D366] hover:bg-[#22c35e] text-white font-semibold rounded-lg transition-colors duration-300'
              animate={{ scale: [1, 1.015, 1] }}
              transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
            >
              <FaWhatsapp size={20} />
              WhatsApp Us
            </motion.a>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
