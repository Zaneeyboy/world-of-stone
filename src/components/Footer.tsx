import Link from 'next/link';
import { FaWhatsapp, FaInstagram } from 'react-icons/fa';
import { SiTiktok } from 'react-icons/si';
import { HiLocationMarker } from 'react-icons/hi';

import { WHATSAPP_NUMBER } from '@/lib/contact';
const CALL_NUMBER = process.env.NEXT_PUBLIC_CALL_NUMBER ?? '+18686204109';
const INSTAGRAM_URL = process.env.NEXT_PUBLIC_INSTAGRAM_URL ?? '#';
const TIKTOK_URL = process.env.NEXT_PUBLIC_TIKTOK_URL ?? '#';
const MAPS_URL = process.env.NEXT_PUBLIC_MAPS_URL ?? 'https://maps.app.goo.gl/8q9uzZbqeAodc49x9';
const POCKETCARD_URL = process.env.NEXT_PUBLIC_POCKETCARD_URL ?? '#';
const XENOVIA_LINK_URL = process.env.NEXT_PUBLIC_XENOVIA_LINK_URL ?? 'https://xenoviatech.com';

export default function Footer() {
  const normalizedCallLink = `tel:${CALL_NUMBER.replace(/[^+\d]/g, '')}`;

  return (
    <footer id='site-footer' className='mt-auto border-t border-border bg-surface'>
      <div className='max-w-7xl mx-auto px-6 lg:px-8 py-14 lg:py-16'>
        <div className='grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12'>
          <div className='lg:col-span-5'>
            <div className='flex items-center gap-3 mb-4'>
              <span className='w-9 h-9 rounded-lg bg-linear-to-br from-stone to-gold text-white flex items-center justify-center text-sm font-semibold font-display shadow-md'>◆</span>
              <span className='font-display text-2xl font-semibold tracking-wide text-foreground'>World of Stone</span>
            </div>
            <p className='text-sm leading-relaxed text-foreground-muted max-w-md'>Premium stone materials and installation-ready finishes for kitchens, walls, flooring, and commercial spaces.</p>
            <div className='mt-6 flex flex-wrap items-center gap-3'>
              <Link href='/catalog' className='px-4 py-2.5 text-sm font-medium rounded-lg border border-gold text-gold hover:bg-gold hover:text-white transition-colors'>
                Browse Materials
              </Link>
              <a href={normalizedCallLink} className='px-4 py-2.5 text-sm font-medium rounded-lg border border-border text-foreground-muted hover:text-foreground hover:border-gold transition-colors'>
                Call Now
              </a>
            </div>
            <div className='flex items-center gap-3 mt-6'>
              <a
                href={`https://wa.me/${WHATSAPP_NUMBER}`}
                target='_blank'
                rel='noopener noreferrer'
                className='w-10 h-10 rounded-full border border-border flex items-center justify-center text-foreground-muted hover:text-gold hover:border-gold transition-colors'
                aria-label='WhatsApp'
              >
                <FaWhatsapp size={18} />
              </a>
              <a
                href={INSTAGRAM_URL}
                target='_blank'
                rel='noopener noreferrer'
                className='w-10 h-10 rounded-full border border-border flex items-center justify-center text-foreground-muted hover:text-gold hover:border-gold transition-colors'
                aria-label='Instagram'
              >
                <FaInstagram size={18} />
              </a>
              <a
                href={TIKTOK_URL}
                target='_blank'
                rel='noopener noreferrer'
                className='w-10 h-10 rounded-full border border-border flex items-center justify-center text-foreground-muted hover:text-gold hover:border-gold transition-colors'
                aria-label='TikTok'
              >
                <SiTiktok size={16} />
              </a>
              <a
                href={MAPS_URL}
                target='_blank'
                rel='noopener noreferrer'
                className='w-10 h-10 rounded-full border border-border flex items-center justify-center text-foreground-muted hover:text-gold hover:border-gold transition-colors'
                aria-label='Location map'
              >
                <HiLocationMarker size={17} />
              </a>
              <a
                href={POCKETCARD_URL}
                target='_blank'
                rel='noopener noreferrer'
                className='w-10 h-10 rounded-full border border-border flex items-center justify-center text-[11px] font-bold tracking-tight text-foreground-muted hover:text-gold hover:border-gold transition-colors'
                aria-label='PocketCard'
                title='PocketCard'
              >
                PC
              </a>
            </div>
          </div>

          <div className='lg:col-span-3'>
            <h3 className='text-xs font-semibold uppercase tracking-[0.18em] text-foreground-muted mb-4'>Explore</h3>
            <ul className='space-y-2.5'>
              {[
                { href: '/', label: 'Home' },
                { href: '/catalog', label: 'Materials' },
                { href: '/projects', label: 'Projects' },
                { href: '/about', label: 'About' },
                { href: '/contact', label: 'Contact' },
                { href: '/support', label: 'Help' },
              ].map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className='text-sm text-foreground-muted hover:text-foreground transition-colors'>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className='lg:col-span-4'>
            <h3 className='text-xs font-semibold uppercase tracking-[0.18em] text-foreground-muted mb-4'>Top Materials</h3>
            <ul className='space-y-2.5'>
              {[
                { label: 'Granite', value: 'granite' },
                { label: 'Quartz', value: 'quartz' },
                { label: 'Marble', value: 'marble' },
                { label: 'Onyx', value: 'onyx' },
                { label: 'Flagstone', value: 'flagstone' },
                { label: 'Sandstone', value: 'sandstone' },
              ].map((mat) => (
                <li key={mat.value}>
                  <Link href={`/catalog?material=${mat.value}`} className='text-sm text-foreground-muted hover:text-foreground transition-colors'>
                    {mat.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className='mt-12 pt-6 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3'>
          <p className='text-xs text-foreground-muted/70'>&copy; {new Date().getFullYear()} World of Stone. All rights reserved.</p>
          <div className='flex items-center gap-4 text-xs text-foreground-muted/70'>
            <Link href='/contact' className='hover:text-foreground transition-colors'>
              Contact
            </Link>
            <span className='text-border'>|</span>
            <Link href='/privacy' className='hover:text-foreground transition-colors'>
              Privacy
            </Link>
            <span className='text-border'>|</span>
            <a href={XENOVIA_LINK_URL} target='_blank' rel='noopener noreferrer' className='hover:text-foreground transition-colors'>
              Built by Xenovia Tech
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
