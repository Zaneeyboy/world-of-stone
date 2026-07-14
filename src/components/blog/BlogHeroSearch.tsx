'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';

interface BlogHeroSearchProps {
  initialQuery: string;
}

export default function BlogHeroSearch({ initialQuery }: BlogHeroSearchProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [term, setTerm] = useState(initialQuery);

  useEffect(() => {
    setTerm(initialQuery);
  }, [initialQuery]);

  useEffect(() => {
    const timer = setTimeout(() => {
      const value = term.trim();
      const nextUrl = value ? `${pathname}?q=${encodeURIComponent(value)}` : pathname;
      router.replace(nextUrl, { scroll: false });
    }, 320);

    return () => clearTimeout(timer);
  }, [term, pathname, router]);

  return (
    <div className='flex flex-col md:flex-row gap-3'>
      <label htmlFor='blog-search' className='sr-only'>
        Search blog articles
      </label>
      <input
        id='blog-search'
        type='search'
        name='q'
        value={term}
        onChange={(e) => setTerm(e.target.value)}
        placeholder='Search guides, topics, materials, tags, and keywords'
        className='w-full rounded-xl border border-border bg-background px-4 py-3.5 text-sm text-foreground placeholder:text-foreground-muted focus:outline-none focus:ring-2 focus:ring-gold/30'
      />
      <button
        type='button'
        onClick={() => {
          const value = term.trim();
          const nextUrl = value ? `${pathname}?q=${encodeURIComponent(value)}` : pathname;
          router.replace(nextUrl, { scroll: false });
        }}
        className='rounded-xl bg-[#c7691f] px-6 py-3.5 text-sm font-semibold text-white hover:bg-[#b95f1d] transition-colors'
      >
        Search Articles
      </button>
    </div>
  );
}
