import Link from 'next/link';
import { SHOWROOM_MAPS_URL } from '@/lib/siteFacts';
import { FaWhatsapp, FaInstagram } from 'react-icons/fa';
import { SiTiktok } from 'react-icons/si';
import { HiLocationMarker } from 'react-icons/hi';

import { WHATSAPP_NUMBER } from '@/lib/contact';
const CALL_NUMBER = process.env.NEXT_PUBLIC_CALL_NUMBER ?? '+18686204109';
const INSTAGRAM_URL = process.env.NEXT_PUBLIC_INSTAGRAM_URL ?? '#';
const TIKTOK_URL = process.env.NEXT_PUBLIC_TIKTOK_URL ?? '#';
const MAPS_URL = SHOWROOM_MAPS_URL;
const POCKETCARD_URL = process.env.NEXT_PUBLIC_POCKETCARD_URL ?? '#';
const XENOVIA_LINK_URL = process.env.NEXT_PUBLIC_XENOVIA_LINK_URL ?? 'https://xenoviatech.com';

/** A link whose address was never set (still `#`) would only reopen this page in a new tab, so it is left out. */
function isSet(url: string): boolean {
  return url.trim() !== '' && url.trim() !== '#';
}

export default function Footer() {
  const normalizedCallLink = `tel:${CALL_NUMBER.replace(/[^+\d]/g, '')}`;
  const socialLinks = [
    { label: 'WhatsApp', href: `https://wa.me/${WHATSAPP_NUMBER}`, icon: <FaWhatsapp size={18} aria-hidden /> },
    { label: 'Instagram', href: INSTAGRAM_URL, icon: <FaInstagram size={18} aria-hidden /> },
    { label: 'TikTok', href: TIKTOK_URL, icon: <SiTiktok size={16} aria-hidden /> },
    { label: 'Location map', href: MAPS_URL, icon: <HiLocationMarker size={17} aria-hidden /> },
    { label: 'PocketCard', href: POCKETCARD_URL, icon: <span className='text-[11px] font-bold tracking-tight'>PC</span> },
  ].filter((link) => isSet(link.href));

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
              {socialLinks.map((link) => (
                <a
                  key={link.label}
                  href={link.href}
                  target='_blank'
                  rel='noopener noreferrer'
                  className='w-11 h-11 rounded-full border border-border flex items-center justify-center text-foreground-muted hover:text-gold hover:border-gold transition-colors'
                  aria-label={link.label}
                  title={link.label}
                >
                  {link.icon}
                </a>
              ))}
            </div>
          </div>

          <div className='lg:col-span-3'>
            <h3 className='text-xs font-semibold uppercase tracking-[0.18em] text-foreground-muted mb-4'>Explore</h3>
            <ul className='space-y-0.5'>
              {[
                { href: '/', label: 'Home' },
                { href: '/catalog', label: 'Materials' },
                { href: '/projects', label: 'Projects' },
                { href: '/about', label: 'About' },
                { href: '/contact', label: 'Contact' },
                { href: '/support', label: 'Help' },
              ].map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className='inline-flex min-h-11 items-center text-sm text-foreground-muted hover:text-foreground transition-colors'>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className='lg:col-span-4'>
            <h3 className='text-xs font-semibold uppercase tracking-[0.18em] text-foreground-muted mb-4'>Top Materials</h3>
            <ul className='space-y-0.5'>
              {[
                { label: 'Granite', value: 'granite' },
                { label: 'Quartz', value: 'quartz' },
                { label: 'Marble', value: 'marble' },
                { label: 'Onyx', value: 'onyx' },
                { label: 'Flagstone', value: 'flagstone' },
                { label: 'Sandstone', value: 'sandstone' },
              ].map((mat) => (
                <li key={mat.value}>
                  <Link href={`/catalog?material=${mat.value}`} className='inline-flex min-h-11 items-center text-sm text-foreground-muted hover:text-foreground transition-colors'>
                    {mat.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className='mt-12 pt-6 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3'>
          <p className='text-xs text-foreground-muted/70'>&copy; {new Date().getFullYear()} World of Stone. All rights reserved.</p>
          <div className='flex flex-wrap items-center justify-center gap-x-4 text-xs text-foreground-muted/70'>
            <Link href='/contact' className='inline-flex min-h-11 items-center hover:text-foreground transition-colors'>
              Contact
            </Link>
            <span className='text-border' aria-hidden='true'>|</span>
            <Link href='/privacy' className='inline-flex min-h-11 items-center hover:text-foreground transition-colors'>
              Privacy
            </Link>
            <span className='text-border' aria-hidden='true'>|</span>
            <a href={XENOVIA_LINK_URL} target='_blank' rel='noopener noreferrer' className='inline-flex min-h-11 items-center hover:text-foreground transition-colors'>
              Built by Xenovia Tech
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
