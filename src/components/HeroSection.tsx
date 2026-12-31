import Link from 'next/link';
import { HiArrowRight, HiPhone, HiCalculator, HiLocationMarker } from 'react-icons/hi';
import { FaInstagram, FaWhatsapp } from 'react-icons/fa';
import StoneSurface, { type StoneKind } from './StoneSurface';
import PhotoOverStone from './PhotoOverStone';
import { WHATSAPP_NUMBER, DIRECT_PHONE_NUMBER, whatsappLink } from '@/lib/contact';

const INSTAGRAM_URL = process.env.NEXT_PUBLIC_INSTAGRAM_URL ?? '#';
const POCKETCARD_URL = process.env.NEXT_PUBLIC_POCKETCARD_URL ?? '#';

/**
 * Hero photo. The drawn stone underneath shows if this is empty or fails to
 * load, so the hero never goes blank. After re-uploading photos to Cloudflare,
 * put the new image URL here.
 */
const HERO_PHOTO = 'https://imagedelivery.net/ecdEo-DBm7G7aeUYmdFLBA/ddc0ec99-84aa-4f56-47bc-8dda5d8ea700/public';

const SLABS: Array<{ kind: StoneKind; name: string; href: string }> = [
  { kind: 'granite', name: 'Granite', href: '/catalog?material=granite' },
  { kind: 'marble', name: 'Marble', href: '/catalog?material=marble' },
  { kind: 'quartz', name: 'Quartz', href: '/catalog?material=quartz' },
  { kind: 'onyx', name: 'Onyx', href: '/catalog?material=onyx' },
];

const chip =
  'inline-flex min-h-11 items-center gap-2 rounded-full border border-foreground/15 bg-white/75 backdrop-blur-sm px-3 py-1.5 text-xs font-medium text-foreground hover:border-gold/55 hover:bg-white transition-colors';

export default function HeroSection() {
  return (
    <section className='relative overflow-hidden pt-16 sm:pt-20 lg:min-h-[92vh] lg:flex lg:items-center'>
      {/* Stone first, photo on top when there is one */}
      <StoneSurface kind='calacatta' id='hero' />
      <PhotoOverStone src={HERO_PHOTO} alt='' fill priority sizes='100vw' quality={75} className='object-cover object-center opacity-60' />
      <div className='absolute inset-0 bg-linear-to-r from-[#faf9f7]/95 via-[#faf9f7]/75 to-[#faf9f7]/10' />
      <div className='absolute inset-x-0 bottom-0 h-32 bg-linear-to-b from-transparent to-[#faf9f7]' />

      <div className='relative z-10 w-full max-w-7xl mx-auto px-6 lg:px-8 py-16 sm:py-20 lg:py-24 grid lg:grid-cols-[1.15fr_0.85fr] gap-14 items-center'>
        <div className='max-w-2xl'>
          <div className='hero-rise h-1 w-10 bg-gold mb-8 rounded-full' />
          <p className='hero-rise text-sm md:text-base font-semibold text-gold uppercase tracking-[0.24em] mb-5' style={{ animationDelay: '60ms' }}>
            Granite · Marble · Quartz · Quartzite
          </p>
          <h1 className='hero-rise font-display text-5xl md:text-6xl lg:text-7xl font-light text-foreground leading-[1.04] tracking-tight mb-6' style={{ animationDelay: '120ms' }}>
            Stone that makes the <span className='italic text-gold'>room</span>.
          </h1>
          <p className='hero-rise text-lg md:text-xl text-foreground/80 max-w-xl mb-10 leading-relaxed' style={{ animationDelay: '180ms' }}>
            Imported slabs and countertops for kitchens, bathrooms and commercial spaces across Trinidad &amp; Tobago, chosen with you in our Cunupia showroom, then cut and installed by our own team.
          </p>

          <div className='hero-rise flex flex-col sm:flex-row gap-3 pr-20 sm:pr-0' style={{ animationDelay: '240ms' }}>
            <Link
              href='#visit'
              className='inline-flex items-center justify-center gap-2 px-7 py-4 bg-gold hover:bg-[#b95f1d] text-white font-semibold rounded-lg transition-colors duration-300 shadow-lg shadow-gold/20'
            >
              <HiLocationMarker size={18} />
              Visit the Showroom
            </Link>
            <Link
              href='/catalog'
              className='inline-flex items-center justify-center gap-2 px-7 py-4 bg-foreground hover:bg-black text-white font-semibold rounded-lg transition-colors duration-300'
            >
              Browse Materials
              <HiArrowRight size={18} />
            </Link>
            <Link
              href='#quick-quote'
              className='inline-flex items-center justify-center gap-2 px-7 py-4 border-2 border-foreground/20 text-foreground hover:border-foreground/40 hover:bg-white/70 font-semibold rounded-lg transition-colors duration-300'
            >
              <HiCalculator size={18} />
              Ballpark Price
            </Link>
          </div>

          <div className='hero-rise mt-5 flex flex-wrap items-center gap-2' style={{ animationDelay: '300ms' }}>
            <a href={`tel:+${DIRECT_PHONE_NUMBER.replace(/\D/g, '')}`} className={chip} aria-label='Call World of Stone'>
              <HiPhone size={14} className='text-gold' />
              Call
            </a>
            <a href={whatsappLink()} target='_blank' rel='noopener noreferrer' className={chip} aria-label='Chat on WhatsApp' data-wa={WHATSAPP_NUMBER}>
              <FaWhatsapp size={14} color='#25D366' />
              WhatsApp
            </a>
            <a href={INSTAGRAM_URL} target='_blank' rel='noopener noreferrer' className={chip} aria-label='Visit Instagram profile'>
              <FaInstagram size={14} />
              Instagram
            </a>
            <a href={POCKETCARD_URL} target='_blank' rel='noopener noreferrer' className={chip} aria-label='Open PocketCard profile'>
              <span className='inline-flex h-4 w-4 items-center justify-center rounded bg-gold text-white text-[9px] font-bold'>PC</span>
              PocketCard
            </a>
          </div>
        </div>

        {/* A fanned stack of slabs: the first thing that says "stone company" */}
        <nav className='relative hidden sm:block h-90 lg:h-130' aria-label='Browse by stone'>
          {SLABS.map((slab, i) => (
            <Link
              key={slab.kind}
              href={slab.href}
              className='hero-slab group absolute left-1/2 top-1/2 w-56 lg:w-64 aspect-[3/4] -ml-28 lg:-ml-32 -mt-38 lg:-mt-42 rounded-xl overflow-hidden shadow-2xl ring-1 ring-black/5 focus-visible:outline-2 focus-visible:outline-gold'
              style={{ ['--slab-r' as string]: `${(i - 1.5) * 9}deg`, ['--slab-x' as string]: `${(i - 1.5) * 64}px`, zIndex: 10 + i, animationDelay: `${200 + i * 90}ms` }}
            >
              <StoneSurface kind={slab.kind} id={`hero-slab-${slab.kind}`} />
              <div className='absolute inset-0 bg-linear-to-t from-black/55 via-transparent to-white/10' />
              <span className='absolute bottom-4 left-4 right-4 flex items-center justify-between text-white'>
                <span className='font-display text-2xl font-medium drop-shadow'>{slab.name}</span>
                <HiArrowRight className='opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-all' />
              </span>
            </Link>
          ))}
        </nav>
      </div>
    </section>
  );
}
