import type { Metadata } from 'next';
import Link from 'next/link';
import { FaWhatsapp } from 'react-icons/fa';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import StoneSurface from '@/components/StoneSurface';
import { whatsappLink } from '@/lib/contact';

export const metadata: Metadata = {
  title: 'Page not found',
  robots: { index: false, follow: true },
};

export default function NotFound() {
  return (
    <>
      <Navbar />
      <main id='main-content' tabIndex={-1} className='relative flex min-h-[70vh] items-center overflow-hidden bg-background px-6 pt-32 pb-20 focus:outline-none'>
        <div className='pointer-events-none absolute inset-0 opacity-25' aria-hidden>
          <StoneSurface kind='calacatta' id='nf-stone' className='h-full w-full' />
        </div>
        <div className='relative mx-auto max-w-xl text-center'>
          <p className='text-xs font-semibold uppercase tracking-[0.3em] text-gold'>Page not found</p>
          <h1 className='mt-4 font-display text-5xl text-foreground md:text-6xl'>This slab isn&rsquo;t in the yard</h1>
          <p className='mt-5 text-foreground-muted'>The page may have moved, or the link may be old. Browse the stones we carry, or message us and we&rsquo;ll point you the right way.</p>
          <div className='mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row'>
            <Link href='/catalog' className='rounded-full bg-gold px-6 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90'>
              Browse stones
            </Link>
            <a href={whatsappLink('Hi World of Stone, I was looking for something on your website.')} target='_blank' rel='noopener noreferrer' className='flex items-center gap-2 rounded-full border border-foreground/20 px-6 py-3 text-sm font-semibold text-foreground transition-colors hover:border-gold hover:text-gold'>
              <FaWhatsapp size={16} /> WhatsApp us
            </a>
          </div>
          <Link href='/' className='mt-6 inline-block text-sm text-foreground-muted underline-offset-4 hover:underline'>
            Back to the home page
          </Link>
        </div>
      </main>
      <Footer />
    </>
  );
}
