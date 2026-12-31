'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { FaWhatsapp } from 'react-icons/fa';
import { whatsappLink } from '@/lib/contact';

export default function GlobalRouteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main id='main-content' tabIndex={-1} className='flex min-h-[70vh] items-center justify-center bg-background px-6 py-24 focus:outline-none'>
      <div className='max-w-lg text-center'>
        <p className='text-xs font-semibold uppercase tracking-[0.3em] text-gold'>Something went wrong</p>
        <h1 className='mt-4 font-display text-4xl text-foreground md:text-5xl'>We couldn&rsquo;t load this page</h1>
        <p className='mt-4 text-foreground-muted'>Please try again. If it keeps happening, message us on WhatsApp and we&rsquo;ll help straight away.</p>
        <div className='mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row'>
          <button onClick={reset} className='rounded-full bg-gold px-6 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90'>
            Try again
          </button>
          <a href={whatsappLink('Hi World of Stone, a page on your website would not load.')} target='_blank' rel='noopener noreferrer' className='flex items-center gap-2 rounded-full border border-foreground/20 px-6 py-3 text-sm font-semibold text-foreground hover:border-gold hover:text-gold'>
            <FaWhatsapp size={16} /> WhatsApp us
          </a>
        </div>
        <Link href='/' className='mt-6 inline-block text-sm text-foreground-muted hover:underline'>
          Back to the home page
        </Link>
      </div>
    </main>
  );
}
