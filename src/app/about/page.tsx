import type { Metadata } from 'next';
import { SHOWROOM_ADDRESS, SHOWROOM_HOURS_SHORT, SHOWROOM_LOCALITY, SHOWROOM_MAPS_URL, SHOWROOM_STREET, YEARS_IN_BUSINESS } from '@/lib/siteFacts';
import Image from 'next/image';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import WhatsAppButton from '@/components/WhatsAppButton';
import PageWrapper from '@/components/PageWrapper';
import SeoBreadcrumbJsonLd from '@/components/SeoBreadcrumbJsonLd';
import { FaInstagram } from 'react-icons/fa';
import { SiTiktok } from 'react-icons/si';
import { HiLocationMarker } from 'react-icons/hi';
import { getSiteUrl, SHARE_IMAGE } from '@/lib/seo/config';

const SITE_URL = getSiteUrl();

export const metadata: Metadata = {
  title: 'About Us',
  description: 'Learn about World of Stone — our story, experience, and commitment to premium stone materials for residential, commercial, and hospitality projects across Trinidad & Tobago.',
  alternates: {
    canonical: `${SITE_URL}/about`,
  },
  openGraph: {
    title: 'About Us | World of Stone',
    description: 'Learn about World of Stone and our commitment to premium materials and expert installation.',
    url: `${SITE_URL}/about`,
    images: [SHARE_IMAGE],
  },
};

const milestones = [
  { year: '2004', desc: 'Founded in Trinidad as a specialist natural stone materials supplier.' },
  { year: '2010', desc: 'Expanded into full installation services — kitchen tops, vanities, and staircases.' },
  { year: '2016', desc: 'Entered commercial contracts with hotels, restaurants, bars, and housing developments.' },
  { year: '2021', desc: 'Reached 500+ projects milestone across residential, hospitality, and commercial sectors.' },
  { year: '2025', desc: 'Launched online catalog and quote system for convenient island-wide supply and inquiry.' },
];

const INSTAGRAM_URL = process.env.NEXT_PUBLIC_INSTAGRAM_URL ?? '#';
const TIKTOK_URL = process.env.NEXT_PUBLIC_TIKTOK_URL ?? '#';
const MAPS_URL = SHOWROOM_MAPS_URL;
const POCKETCARD_URL = process.env.NEXT_PUBLIC_POCKETCARD_URL ?? '#';

export default function AboutPage() {
  const siteUrl = SITE_URL;

  return (
    <>
      <SeoBreadcrumbJsonLd
        siteUrl={siteUrl}
        items={[
          { name: 'Home', path: '/' },
          { name: 'About', path: '/about' },
        ]}
      />
      <Navbar />
      <PageWrapper>
        {/* Hero */}
        <div className='border-b border-border bg-surface'>
          <div className='max-w-7xl mx-auto px-6 lg:px-8 py-20'>
            <div className='flex items-center gap-3 mb-3'>
              <div className='h-px w-8 bg-gold' />
              <span className='text-xs font-semibold tracking-[0.2em] uppercase text-gold'>Our Story</span>
            </div>
            <h1 className='font-display text-5xl md:text-6xl font-semibold leading-tight max-w-2xl'>
              Built on Stone. <br />
              <span className='text-gold-gradient'>Built to Last.</span>
            </h1>
          </div>
        </div>

        {/* Body */}
        <div className='max-w-7xl mx-auto px-6 lg:px-8 py-20'>
          <div className='grid grid-cols-1 lg:grid-cols-2 gap-16'>
            {/* Story */}
            <div>
              <h2 className='font-display text-3xl font-semibold mb-6'>Who We Are</h2>
              <div className='space-y-4 text-foreground-muted text-sm leading-relaxed'>
                <p>
                  World of Stone is Trinidad & Tobago’s premier supplier and installer of natural stone. We source granite, marble, quartz, limestone, travertine, and exotic stone from trusted
                  quarries around the world — and deliver them directly to homeowners, architects, contractors, and developers across T&T.
                </p>
                <p>
                  What began in 2004 as a stone materials supplier has grown into a full-service company handling everything from kitchen tops, waterfall edges, and vanities to staircase cladding,
                  pool edge coping, wall cladding, fountains, and large-scale commercial and hospitality installations.
                </p>
                <p>
                  We believe that great stone is not just a surface — it is a statement. Every slab we supply is personally selected for its quality, character, and longevity. We take pride in
                  matching the right material to the right project, every time.
                </p>
              </div>

              {/* Stats */}
              <div className='grid grid-cols-2 md:grid-cols-4 gap-6 mt-10 pt-10 border-t border-border'>
                {[
                  { value: '200+', label: 'Stone Varieties' },
                  { value: '500+', label: 'Projects Completed' },
                  ...(YEARS_IN_BUSINESS ? [{ value: YEARS_IN_BUSINESS, label: 'Years of Excellence' }] : []),
                  { value: '100%', label: 'In-House Installation' },
                ].map((stat) => (
                  <div key={stat.label} className='col-span-1'>
                    <p className='font-display text-4xl font-semibold text-gold'>{stat.value}</p>
                    <p className='text-xs text-foreground-muted uppercase tracking-wider mt-1'>{stat.label}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Timeline */}
            <div>
              <h2 className='font-display text-3xl font-semibold mb-8'>Our Journey</h2>
              <div className='relative pl-6 border-l border-border'>
                {milestones.map((m, i) => (
                  <div key={m.year} className={`relative pb-8 ${i === milestones.length - 1 ? '' : ''}`}>
                    {/* Dot */}
                    <div className='absolute -left-6.25 top-0 w-3 h-3 rounded-full bg-gold border-2 border-background' />
                    <p className='text-xs font-semibold text-gold uppercase tracking-widest mb-1'>{m.year}</p>
                    <p className='text-sm text-foreground-muted leading-relaxed'>{m.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Location */}
          <div className='mt-20 pt-16 border-t border-border'>
            <div className='grid grid-cols-1 md:grid-cols-2 gap-12 items-center'>
              <div>
                <h2 className='font-display text-3xl font-semibold mb-4'>Where We Are</h2>
                <p className='text-foreground-muted text-sm leading-relaxed mb-6'>
                  Our showroom and stone yard is based in Trinidad. We supply and install throughout Trinidad & Tobago, serving homeowners, contractors, hospitality venues, housing developers, and
                  commercial clients island-wide.
                </p>
                <div className='space-y-2 text-sm text-foreground-muted'>
                  <p>
                    <span className='text-foreground font-medium'>Location:</span>{' '}
                    <a href={MAPS_URL} target='_blank' rel='noopener noreferrer' className='hover:text-gold transition-colors'>
                      {SHOWROOM_ADDRESS}
                    </a>
                  </p>
                  <p>
                    <span className='text-foreground font-medium'>Service Area:</span> Trinidad & Tobago
                  </p>
                  <p>
                    <span className='text-foreground font-medium'>Hours:</span> {SHOWROOM_HOURS_SHORT}
                  </p>
                  <p>
                    <a href={MAPS_URL} target='_blank' rel='noopener noreferrer' className='inline-flex items-center gap-1.5 text-gold hover:text-gold-light transition-colors'>
                      <HiLocationMarker size={16} />
                      Open in Maps
                    </a>
                  </p>
                </div>
              </div>

              {/* Location image */}
              <div className='relative aspect-video border border-border overflow-hidden'>
                <Image
                  src='https://imagedelivery.net/ecdEo-DBm7G7aeUYmdFLBA/5c6edc12-e764-4174-df2d-2a5ce4f4ab00/w=1200'
                  alt='World of Stone showroom and installation work'
                  fill
                  className='object-cover object-center'
                  sizes='(max-width: 768px) 100vw, 50vw'
                  quality={90}
                />
                <div className='absolute inset-0 bg-linear-to-t from-black/65 via-black/25 to-transparent' />
                <div className='absolute bottom-0 left-0 right-0 p-4'>
                  <p className='text-white text-xs tracking-widest uppercase font-semibold'>Visit Our Showroom</p>
                </div>
              </div>
            </div>
          </div>

          {/* Social links */}
          <div className='mt-20 pt-16 border-t border-border'>
            <div className='max-w-3xl'>
              <h2 className='font-display text-3xl font-semibold mb-4'>Connect With Us</h2>
              <p className='text-foreground-muted text-sm leading-relaxed mb-8'>Follow us and reach us quickly through the channels below.</p>
            </div>

            <div className='grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4'>
              <a href={POCKETCARD_URL} target='_blank' rel='noopener noreferrer' className='flex items-center gap-3 border border-border bg-surface p-4 hover:border-gold transition-colors'>
                <div className='w-10 h-10 rounded-full border border-border flex items-center justify-center text-xs font-bold tracking-tight text-gold'>PC</div>
                <div>
                  <p className='text-sm font-semibold'>PocketCard</p>
                  <p className='text-xs text-foreground-muted'>Connect with World of Stone</p>
                </div>
              </a>

              <a href={MAPS_URL} target='_blank' rel='noopener noreferrer' className='flex items-center gap-3 border border-border bg-surface p-4 hover:border-gold transition-colors'>
                <div className='w-10 h-10 rounded-full border border-border flex items-center justify-center text-foreground-muted'>
                  <HiLocationMarker size={18} />
                </div>
                <div>
                  <p className='text-sm font-semibold'>Maps</p>
                  <p className='text-xs text-foreground-muted'>{SHOWROOM_STREET}, {SHOWROOM_LOCALITY}</p>
                </div>
              </a>

              <a href={INSTAGRAM_URL} target='_blank' rel='noopener noreferrer' className='flex items-center gap-3 border border-border bg-surface p-4 hover:border-gold transition-colors'>
                <div className='w-10 h-10 rounded-full border border-border flex items-center justify-center text-foreground-muted'>
                  <FaInstagram size={17} />
                </div>
                <div>
                  <p className='text-sm font-semibold'>Instagram</p>
                  <p className='text-xs text-foreground-muted'>Daily project highlights</p>
                </div>
              </a>

              <a href={TIKTOK_URL} target='_blank' rel='noopener noreferrer' className='flex items-center gap-3 border border-border bg-surface p-4 hover:border-gold transition-colors'>
                <div className='w-10 h-10 rounded-full border border-border flex items-center justify-center text-foreground-muted'>
                  <SiTiktok size={16} />
                </div>
                <div>
                  <p className='text-sm font-semibold'>TikTok</p>
                  <p className='text-xs text-foreground-muted'>Behind-the-scenes installs</p>
                </div>
              </a>
            </div>
          </div>
        </div>
      </PageWrapper>
      <Footer />
      <WhatsAppButton variant='floating' />
    </>
  );
}
