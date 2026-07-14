'use client';

import { motion } from 'framer-motion';
import { HiCheck, HiSparkles } from 'react-icons/hi';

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
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://worldofstone.co.za';
  const howToJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'HowTo',
    name: 'World of Stone project process',
    description: 'How World of Stone guides projects from planning through final installation.',
    totalTime: 'P14D',
    supply: [
      {
        '@type': 'HowToSupply',
        name: 'Project dimensions and design preferences',
      },
      {
        '@type': 'HowToSupply',
        name: 'Material selection requirements',
      },
    ],
    step: steps.map((step, index) => ({
      '@type': 'HowToStep',
      position: index + 1,
      name: step.title,
      text: step.desc,
      url: `${siteUrl}#process-step-${index + 1}`,
    })),
  };

  return (
    <section className='relative overflow-hidden bg-surface py-24 md:py-32 px-6 lg:px-8'>
      <script type='application/ld+json' dangerouslySetInnerHTML={{ __html: JSON.stringify(howToJsonLd) }} />
      <div className='pointer-events-none absolute inset-0'>
        <div className='absolute left-0 top-10 h-52 w-52 rounded-full bg-gold/10 blur-3xl' />
        <div className='absolute right-0 bottom-0 h-64 w-64 rounded-full bg-stone/10 blur-3xl' />
      </div>

      <div className='relative max-w-7xl mx-auto'>
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} transition={{ duration: 0.65 }} viewport={{ once: true }} className='mb-14 max-w-3xl'>
          <div className='inline-flex items-center gap-3 mb-6'>
            <div className='w-2 h-2 rounded-full bg-gold' />
            <span className='text-xs font-semibold tracking-widest uppercase text-stone'>Our Process</span>
          </div>
          <h2 className='text-4xl md:text-5xl lg:text-6xl font-light text-foreground leading-[1.15] mb-6'>From Vision to Reality</h2>
          <p className='text-base sm:text-lg text-foreground/85'>
            A refined, end-to-end journey where every stage is coordinated by one expert team for consistency, accuracy, and exceptional finish quality.
          </p>
        </motion.div>

        {/* Process Timeline */}
        <div className='relative'>
          <div className='absolute left-5 top-3 bottom-3 w-px bg-linear-to-b from-gold/30 via-gold/25 to-transparent md:hidden' />
          <div className='hidden xl:block absolute left-0 right-0 top-[3.25rem] h-px bg-linear-to-r from-transparent via-gold/30 to-transparent' />

          <div className='grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 md:gap-6'>
            {steps.map((step, idx) => (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: idx * 0.08 }}
                viewport={{ once: true }}
                className='relative h-full pl-12 md:pl-0'
                id={`process-step-${idx + 1}`}
              >
                <div className='absolute left-0 top-2 md:left-5 md:top-3 xl:left-1/2 xl:-translate-x-1/2 xl:-top-1 z-10'>
                  <motion.div
                    className='w-10 h-10 rounded-full border border-gold/45 bg-linear-to-br from-gold to-gold-light text-white flex items-center justify-center font-semibold text-sm shadow-lg shrink-0'
                    whileInView={{ scale: [0.92, 1.04, 1] }}
                    transition={{ duration: 0.45, delay: idx * 0.06 }}
                    viewport={{ once: true }}
                  >
                    {idx + 1}
                  </motion.div>
                </div>

                <div className='h-full min-h-52 rounded-2xl border border-border bg-linear-to-b from-surface to-surface-2 p-5 md:p-6 xl:pt-10 shadow-[0_8px_30px_rgba(45,36,22,0.06)] hover:shadow-[0_18px_38px_rgba(45,36,22,0.10)] hover:border-gold/45 transition-all duration-300 flex flex-col'>
                  <div className='mb-4 inline-flex w-fit items-center gap-1.5 rounded-full border border-gold/30 bg-gold/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-stone'>
                    <HiSparkles size={11} className='text-gold' />
                    Step {idx + 1}
                  </div>

                  <h3 className='text-lg md:text-xl font-semibold text-foreground mb-3 leading-snug'>{step.title}</h3>
                  <p className='text-sm md:text-[15px] text-foreground/85 leading-relaxed flex-1'>{step.desc}</p>

                  <motion.div
                    className='mt-4 inline-flex'
                    initial={{ opacity: 0, scale: 0.8 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.3, delay: idx * 0.05 + 0.15 }}
                    viewport={{ once: true }}
                  >
                    <div className='inline-flex items-center justify-center rounded-full border border-gold/30 bg-gold/10 p-1.5 text-gold'>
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
