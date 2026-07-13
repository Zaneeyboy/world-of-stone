'use client';

import { motion } from 'framer-motion';
import { HiCheck } from 'react-icons/hi';

const steps = [
  {
    title: 'Material Selection',
    desc: 'Browse our curated collection or request specific slabs sourced from around the world.',
  },
  {
    title: 'Consultation',
    desc: 'Discuss your vision, space requirements, and stone preferences with our design consultants.',
  },
  {
    title: 'Fabrication',
    desc: 'Expert precision cutting, edging, and finishing to your exact specifications.',
  },
  {
    title: 'Installation',
    desc: 'Certified installation teams handle every detail with precision and care.',
  },
];

export default function ProcessSection() {
  return (
    <section className='py-24 md:py-32 px-6 lg:px-8 bg-surface overflow-visible'>
      <div className='max-w-7xl mx-auto'>
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }} viewport={{ once: true }} className='mb-12 max-w-3xl'>
          <div className='inline-flex items-center gap-3 mb-6'>
            <div className='w-2 h-2 rounded-full bg-gold' />
            <span className='text-xs font-semibold tracking-widest uppercase text-stone'>Our Process</span>
          </div>
          <h2 className='text-4xl md:text-5xl lg:text-6xl font-light text-foreground leading-[1.15] mb-6'>From Vision to Reality</h2>
          <p className='text-base sm:text-lg text-foreground/85'>A seamless journey from stone selection to final installation, managed by one team with speed, precision, and care.</p>
        </motion.div>

        {/* Process Cards */}
        <div className='relative'>
          <div className='absolute left-5 top-3 bottom-3 w-px bg-linear-to-b from-gold/30 via-gold/20 to-transparent md:hidden' />

          <div className='grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 md:gap-5'>
            {steps.map((step, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: idx * 0.1 }}
                viewport={{ once: true }}
                className='relative h-full pl-12 md:pl-0'
              >
                <motion.div
                  className='absolute left-0 top-1 md:left-4 md:-top-3 w-10 h-10 rounded-full bg-gold text-white flex items-center justify-center font-bold text-sm shadow-md shrink-0'
                  whileInView={{ scale: 1.06 }}
                  transition={{ type: 'spring', stiffness: 220 }}
                  viewport={{ once: true }}
                >
                  {idx + 1}
                </motion.div>

                <div className='h-full min-h-44 bg-surface-2 rounded-xl p-4 md:p-5 border border-border hover:border-gold/70 transition-colors duration-300 flex flex-col'>
                  <h3 className='text-base md:text-lg font-semibold text-foreground mb-2'>{step.title}</h3>
                  <p className='text-sm text-foreground/90 leading-relaxed flex-1'>{step.desc}</p>

                  <motion.div className='mt-3 inline-flex' initial={{ opacity: 0, scale: 0 }} whileHover={{ opacity: 1, scale: 1 }} transition={{ type: 'spring', stiffness: 200 }}>
                    <div className='text-gold'>
                      <HiCheck size={18} />
                    </div>
                  </motion.div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
