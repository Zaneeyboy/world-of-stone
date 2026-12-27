import type { Metadata } from 'next';
import { SHOWROOM_HOURS, SHOWROOM_HOURS_SHORT } from '@/lib/siteFacts';
import Link from 'next/link';
import Image from 'next/image';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import WhatsAppButton from '@/components/WhatsAppButton';
import PageWrapper from '@/components/PageWrapper';
import SeoBreadcrumbJsonLd from '@/components/SeoBreadcrumbJsonLd';
import SectionReveal from '@/components/SectionReveal';
import { HiArrowRight, HiCheckCircle } from 'react-icons/hi';
import { getSiteUrl, SHARE_IMAGE } from '@/lib/seo/config';

const SITE_URL = getSiteUrl();
const SERVICES_HERO_IMAGE = 'https://imagedelivery.net/ecdEo-DBm7G7aeUYmdFLBA/25b7565c-6988-4d52-dde8-08377f32c900/w=800';

export const metadata: Metadata = {
  title: 'Services',
  description:
    'World of Stone offers professional stone installation services across Trinidad & Tobago — kitchen tops, vanities, staircases, pool edge coping, wall cladding, waterfall edges, fountains, and more.',
  alternates: {
    canonical: `${SITE_URL}/services`,
  },
  openGraph: {
    title: 'Services | World of Stone',
    description: 'Professional stone installation services across Trinidad & Tobago.',
    url: `${SITE_URL}/services`,
    images: [SHARE_IMAGE],
  },
};

const services = [
  {
    title: 'Kitchen Tops & Backsplashes',
    desc: 'Custom-fabricated granite, marble, and quartz surfaces for kitchens of every style. Straight edges, waterfall drops, and full backsplash panels — all precision-cut and professionally installed.',
  },
  {
    title: 'Waterfall Edges',
    desc: 'Dramatic stone panels cascading floor-to-ceiling alongside kitchen islands and counters. A hallmark of modern luxury design, fabricated seamlessly from a single slab match.',
  },
  {
    title: 'Vanities & Bathrooms',
    desc: 'Bathroom vanity tops, shower niches, tub surrounds, and feature walls in marble, granite, or travertine. We template on-site for a perfect fit every time.',
  },
  {
    title: 'Staircase Cladding',
    desc: 'Stone treads, risers, and side panels that transform staircases into architectural statements. Available in honed, polished, or leathered finishes.',
  },
  {
    title: 'Wall Cladding',
    desc: 'Interior and exterior stone cladding for feature walls, entrances, columns, and facades. Adds texture, depth, and a timeless quality to any space.',
  },
  {
    title: 'Pool Edge Coping',
    desc: 'Slip-resistant marble and granite coping around pool perimeters, cantilevered or bullnose edge profiles. Designed for the tropical climate of Trinidad & Tobago.',
  },
  {
    title: 'Fountains & Water Features',
    desc: 'Custom stone surrounds, basins, and cladding for garden fountains, courtyard water features, and commercial lobby installations.',
  },
  {
    title: 'Flooring',
    desc: 'Large-format stone floor tiles for living areas, lobbies, patios, and commercial spaces. Granite, marble, limestone, and travertine available in a range of finishes.',
  },
];

const coreWorkflow = [
  {
    step: '01',
    title: 'Material Supply',
    desc: 'We help you choose from the materials we stock based on your style, space, and budget requirements.',
  },
  {
    step: '02',
    title: 'Fabrication',
    desc: 'Every slab is measured, cut, edged, and finished to your project dimensions with precision fabrication controls.',
  },
  {
    step: '03',
    title: 'Installation',
    desc: 'Our team installs on-site to ensure proper fit, finish, and long-term durability across residential and commercial jobs.',
  },
];

const clientTypes = [
  {
    type: 'Residential',
    desc: 'Homeowners looking for premium finishes — from kitchen renovations to full interior stone packages.',
    items: ['Kitchen countertops & backsplashes', 'Bathroom vanities & feature walls', 'Staircases & flooring', 'Outdoor entertainment areas'],
  },
  {
    type: 'Hospitality',
    desc: 'Hotels, restaurants, bars, and event venues across Trinidad & Tobago seeking distinctive stone interiors.',
    items: ['Restaurant bar tops & feature walls', 'Hotel lobby flooring & cladding', 'Pool deck coping & surrounds', 'Nightclub & lounge feature elements'],
  },
  {
    type: 'Commercial',
    desc: 'Office buildings, retail spaces, and commercial developments requiring high-specification stone finishes.',
    items: ['Office lobby feature walls', 'Reception desk cladding', 'Commercial bathroom stone', 'Retail display surfaces'],
  },
  {
    type: 'Housing Developments',
    desc: 'Property developers and contractors fitting out multiple units efficiently and to a consistent standard.',
    items: ['Bulk kitchen top supply & installation', 'Bathroom vanity packages', 'Consistent finish across all units', 'Project management support'],
  },
];

const serviceFaqs = [
  {
    q: 'Do you only supply stone, or do you also install?',
    a: 'We provide end-to-end service: supply, fabrication, and installation. One team handles the full process for better fit and finish quality.',
  },
  {
    q: 'What are your opening hours?',
    a: `Our workshop and showroom in Cunupia are open ${SHOWROOM_HOURS.map((h) => `${h.days}, ${h.hours}`).join('; ')}. Come in to see the slabs in person.`,
  },
  {
    q: 'How long does work usually take?',
    a: 'Most jobs are completed within about one week. Larger or more detailed jobs, like staircase cladding and complex layouts, may require more time.',
  },
  {
    q: 'When is the ideal time to start looking for countertops?',
    a: 'Ideally after your cupboards are built and installed, since final dimensions and square footage are used to price most materials and jobs accurately.',
  },
  {
    q: 'Which areas do you serve?',
    a: 'We serve clients across Trinidad and Tobago for both material supply and installation projects.',
  },
  {
    q: 'Can I request a quote for custom work?',
    a: 'Yes. We quote custom dimensions, edge profiles, finish options, and installation requirements for both homes and commercial projects.',
  },
  {
    q: 'Which materials do you work with?',
    a: 'We work with granite, marble, quartz, quartzite, limestone, travertine, sandstone, slate, onyx, and other premium materials.',
  },
  {
    q: 'Do you handle both small and large projects?',
    a: 'Yes. We handle everything from single kitchen upgrades to full residential, hospitality, commercial, and development installations.',
  },
];

export default function ServicesPage() {
  const siteUrl = SITE_URL;
  const servicesJsonLd = {
    '@context': 'https://schema.org',
    '@graph': services.map((svc) => ({
      '@type': 'Service',
      name: svc.title,
      description: svc.desc,
      provider: {
        '@type': 'Organization',
        '@id': `${siteUrl}#organization`,
        name: 'World of Stone',
      },
      areaServed: {
        '@type': 'Country',
        name: 'Trinidad and Tobago',
      },
      serviceType: 'Stone supply and installation',
      url: `${siteUrl}/services`,
    })),
  };

  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: serviceFaqs.map((faq) => ({
      '@type': 'Question',
      name: faq.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.a,
      },
    })),
  };

  return (
    <>
      <script type='application/ld+json' dangerouslySetInnerHTML={{ __html: JSON.stringify(servicesJsonLd) }} />
      <script type='application/ld+json' dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />
      <SeoBreadcrumbJsonLd
        siteUrl={siteUrl}
        items={[
          { name: 'Home', path: '/' },
          { name: 'Services', path: '/services' },
        ]}
      />
      <Navbar />
      <PageWrapper>
        {/* Hero */}
        <section className='relative overflow-hidden border-b border-border min-h-[72vh] flex items-center'>
          <Image
            src={SERVICES_HERO_IMAGE}
            alt='Stone services installation project by World of Stone'
            fill
            className='object-cover object-center'
            priority
            sizes='(max-width: 640px) 100vw, (max-width: 1024px) 90vw, 1280px'
            quality={90}
          />
          <div className='absolute inset-0 bg-linear-to-r from-white/92 via-white/72 to-white/32' />
          <div className='absolute inset-0 bg-linear-to-b from-white/22 via-transparent to-white/42' />
          <div className='absolute inset-y-0 left-0 w-full md:w-[62%] bg-linear-to-r from-white/28 via-white/14 to-transparent' />

          <div className='relative z-10 w-full max-w-7xl mx-auto px-6 lg:px-8 py-24 md:py-28'>
            <div className='flex items-center gap-3 mb-3'>
              <div className='h-px w-8 bg-gold' />
              <span className='text-xs font-semibold tracking-[0.2em] uppercase text-gold'>What We Do</span>
            </div>
            <h1 className='font-display text-5xl md:text-6xl font-semibold leading-tight max-w-2xl text-foreground'>
              Stone, Supplied &<br />
              <span className='font-semibold text-[#8b5b10] [text-shadow:0_1px_0_rgba(255,255,255,0.65),0_2px_8px_rgba(0,0,0,0.16)]'>Expertly Installed.</span>
            </h1>
            <p className='mt-6 text-foreground/85 text-base leading-relaxed max-w-xl'>
              From a single kitchen countertop to complete project fit-outs, World of Stone supplies, fabricates, and installs the materials we stock for residential and commercial clients across
              Trinidad & Tobago.
            </p>
            <div className='mt-8 flex flex-wrap items-center gap-3 text-xs uppercase tracking-[0.14em] text-foreground-muted'>
              <span className='px-3 py-1.5 rounded-full border border-border bg-white/70 backdrop-blur-sm'>Supply</span>
              <span className='px-3 py-1.5 rounded-full border border-border bg-white/70 backdrop-blur-sm'>Fabrication</span>
              <span className='px-3 py-1.5 rounded-full border border-border bg-white/70 backdrop-blur-sm'>Installation</span>
              <span className='px-3 py-1.5 rounded-full border border-border bg-white/70 backdrop-blur-sm'>{SHOWROOM_HOURS_SHORT}</span>
            </div>
          </div>
        </section>

        {/* Core Workflow */}
        <SectionReveal>
          <section className='max-w-7xl mx-auto px-6 lg:px-8 py-16'>
            <div className='flex items-center gap-3 mb-4'>
              <div className='h-px w-8 bg-gold' />
              <span className='text-xs font-semibold tracking-[0.2em] uppercase text-gold'>How We Deliver</span>
            </div>
            <h2 className='font-display text-4xl font-light text-foreground mb-10 leading-tight'>One Team, End-to-End Execution</h2>

            <div className='grid grid-cols-1 md:grid-cols-3 gap-5'>
              {coreWorkflow.map((item, index) => (
                <SectionReveal key={item.step} delayMs={index * 50} yOffset={16} className='h-full'>
                  <article className='rounded-xl border border-border bg-background p-6 relative overflow-hidden group h-full'>
                    <div className='absolute top-0 left-0 h-1 w-full bg-linear-to-r from-gold/20 via-gold to-gold/20 opacity-70' />
                    <p className='text-xs font-semibold tracking-[0.2em] uppercase text-gold mb-3'>{item.step}</p>
                    <h3 className='font-display text-2xl font-semibold text-foreground mb-3 group-hover:text-gold transition-colors'>{item.title}</h3>
                    <p className='text-sm text-foreground-muted leading-relaxed'>{item.desc}</p>
                  </article>
                </SectionReveal>
              ))}
            </div>
          </section>
        </SectionReveal>

        {/* Services Grid */}
        <SectionReveal delayMs={60}>
          <section className='max-w-7xl mx-auto px-6 lg:px-8 py-20'>
            <div className='flex items-center gap-3 mb-4'>
              <div className='h-px w-8 bg-gold' />
              <span className='text-xs font-semibold tracking-[0.2em] uppercase text-gold'>Installation Services</span>
            </div>
            <h2 className='font-display text-4xl font-light text-foreground mb-14 leading-tight'>What We Install</h2>

            <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4'>
              {services.map((svc, index) => (
                <SectionReveal key={svc.title} delayMs={index * 35} yOffset={16}>
                  <div className='bg-background border border-border rounded-xl p-7 group hover:border-gold/35 transition-colors duration-200 h-full flex flex-col'>
                    <p className='text-[11px] font-semibold tracking-[0.18em] uppercase text-gold/80 mb-3'>Service {String(index + 1).padStart(2, '0')}</p>
                    <h3 className='font-display text-xl font-semibold text-foreground mb-3 group-hover:text-gold transition-colors duration-300'>{svc.title}</h3>
                    <div className='w-10 h-px bg-gold/35 group-hover:bg-gold/70 mb-4 transition-colors duration-300' />
                    <p className='text-foreground-muted text-sm leading-relaxed'>{svc.desc}</p>
                  </div>
                </SectionReveal>
              ))}
            </div>
          </section>
        </SectionReveal>

        {/* Client Types */}
        <SectionReveal delayMs={90}>
          <section className='bg-surface border-t border-border'>
            <div className='max-w-7xl mx-auto px-6 lg:px-8 py-20'>
              <div className='flex items-center gap-3 mb-4'>
                <div className='h-px w-8 bg-gold' />
                <span className='text-xs font-semibold tracking-[0.2em] uppercase text-gold'>Who We Serve</span>
              </div>
              <h2 className='font-display text-4xl font-light text-foreground mb-14 leading-tight'>Built for Every Client</h2>

              <div className='grid grid-cols-1 md:grid-cols-2 gap-8'>
                {clientTypes.map((ct, index) => (
                  <SectionReveal key={ct.type} delayMs={index * 55} yOffset={16} className='h-full'>
                    <div className='border border-border p-8 group hover:border-gold/40 transition-colors duration-200 h-full'>
                      <h3 className='font-display text-2xl font-semibold text-gold mb-2'>{ct.type}</h3>
                      <p className='text-foreground-muted text-sm leading-relaxed mb-6'>{ct.desc}</p>
                      <ul className='space-y-2'>
                        {ct.items.map((item) => (
                          <li key={item} className='flex items-start gap-3 text-sm text-foreground-muted'>
                            <HiCheckCircle size={16} className='text-gold/70 mt-0.5 shrink-0' />
                            {item}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </SectionReveal>
                ))}
              </div>
            </div>
          </section>
        </SectionReveal>

        {/* FAQ */}
        <SectionReveal delayMs={120}>
          <section className='bg-surface border-t border-border'>
            <div className='max-w-7xl mx-auto px-6 lg:px-8 py-20'>
              <div className='flex items-center gap-3 mb-4'>
                <div className='h-px w-8 bg-gold' />
                <span className='text-xs font-semibold tracking-[0.2em] uppercase text-gold'>FAQ</span>
              </div>
              <h2 className='font-display text-4xl font-light text-foreground mb-10 leading-tight'>Frequently Asked Questions</h2>

              <div className='grid grid-cols-1 lg:grid-cols-2 gap-5'>
                {serviceFaqs.map((faq, index) => (
                  <SectionReveal key={faq.q} delayMs={index * 35} yOffset={14} className='h-full'>
                    <article className='rounded-xl border border-border bg-background p-6 md:p-7 hover:border-gold/40 transition-colors h-full'>
                      <div className='flex items-start gap-4'>
                        <div className='h-8 w-8 shrink-0 rounded-full border border-gold/50 text-gold text-xs font-semibold flex items-center justify-center'>Q</div>
                        <div>
                          <h3 className='font-semibold text-foreground mb-2 text-lg leading-snug'>{faq.q}</h3>
                          <p className='text-sm text-foreground-muted leading-relaxed'>{faq.a}</p>
                        </div>
                      </div>
                    </article>
                  </SectionReveal>
                ))}
              </div>
            </div>
          </section>
        </SectionReveal>

        {/* CTA */}
        <SectionReveal delayMs={150}>
          <section className='max-w-7xl mx-auto px-6 lg:px-8 py-20 text-center'>
            <div className='h-px w-12 bg-gold mx-auto mb-8' />
            <h2 className='font-display text-4xl md:text-5xl font-light text-foreground mb-6 leading-tight'>
              Ready to Start
              <br />
              <span className='italic text-[#8b5b10] [text-shadow:0_1px_0_rgba(255,255,255,0.55),0_2px_8px_rgba(0,0,0,0.1)]'>Your Project?</span>
            </h2>
            <p className='text-foreground-muted text-sm leading-relaxed max-w-md mx-auto mb-4'>
              Contact us to discuss your project, request a quote, or visit our showroom. We work with clients across Trinidad & Tobago.
            </p>
            <div className='flex flex-col sm:flex-row items-center justify-center gap-4 mt-10'>
              <Link
                href='/contact?intent=quote&source=services'
                className='px-8 py-3 text-sm font-semibold rounded-lg bg-[#c7691f] hover:bg-[#b95f1d] text-white transition-colors duration-200 tracking-wider uppercase inline-flex items-center gap-2'
              >
                Get a Quote
                <HiArrowRight size={14} />
              </Link>
              <Link
                href='/catalog'
                className='px-8 py-3 text-sm font-semibold rounded-lg border border-border text-foreground-muted hover:text-foreground hover:border-foreground/30 transition-all duration-200 tracking-wider uppercase'
              >
                Browse Materials
              </Link>
            </div>
          </section>
        </SectionReveal>
      </PageWrapper>
      <Footer />
      <WhatsAppButton variant='floating' />
    </>
  );
}
