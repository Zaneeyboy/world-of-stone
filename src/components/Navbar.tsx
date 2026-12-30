'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useEffect, useRef } from 'react';
import { HiMenu, HiX, HiLockClosed } from 'react-icons/hi';
import { motion, AnimatePresence } from 'framer-motion';

const navLinks = [
  { href: '/', label: 'Home' },
  { href: '/catalog', label: 'Materials' },
  { href: '/services', label: 'Services' },
  { href: '/blog', label: 'Blog' },
  { href: '/projects', label: 'Projects' },
  { href: '/about', label: 'About' },
  { href: '/visit', label: 'Visit' },
  { href: '/contact', label: 'Contact' },
  { href: '/support', label: 'Help' },
];

export default function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const navContainerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (!navContainerRef.current?.contains(target)) {
        setOpen(false);
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <header ref={navContainerRef} className='fixed top-0 left-0 right-0 z-50 bg-white/95 shadow-lg backdrop-blur-md border-b border-border'>
      <nav className='max-w-7xl mx-auto px-6 lg:px-8 h-18 flex items-center justify-between'>
        {/* Logo */}
        <Link href='/' className='flex items-center gap-2.5 group'>
          <div className='w-8 h-8 rounded-lg bg-linear-to-br from-stone to-gold flex items-center justify-center text-white font-bold text-sm font-display shadow-md group-hover:shadow-lg transition-shadow'>
            ◆
          </div>
          <span className='font-display text-lg font-semibold tracking-tight text-foreground'>World of Stone</span>
        </Link>

        {/* Desktop nav */}
        <ul className='hidden lg:flex items-center gap-8 xl:gap-10'>
          {navLinks.map((link) => (
            <li key={link.href}>
              <Link href={link.href} className={`text-sm font-medium transition-colors duration-200 relative ${pathname === link.href ? 'text-gold' : 'text-foreground-muted hover:text-foreground'}`}>
                {link.label}
                {pathname === link.href && <motion.div className='absolute -bottom-1 left-0 h-0.5 bg-gold' layoutId='navbar-indicator' transition={{ type: 'spring', stiffness: 500, damping: 30 }} />}
              </Link>
            </li>
          ))}
        </ul>

        {/* CTA */}
        <div className='hidden lg:flex items-center gap-3 xl:gap-4'>
          <Link href='/admin/login' className='p-2 transition-colors text-foreground-muted hover:text-foreground' aria-label='Admin'>
            <HiLockClosed size={16} />
          </Link>
          <Link href='/contact' className='px-6 py-2.5 text-sm font-semibold rounded-lg bg-gold hover:bg-gold-light text-white transition-all duration-200 shadow-md hover:shadow-lg'>
            Get Quote
          </Link>
        </div>

        {/* Mobile toggle */}
        <button
          type='button'
          suppressHydrationWarning
          onClick={() => setOpen(!open)}
          className='lg:hidden inline-flex min-h-11 min-w-11 items-center justify-center p-2 transition-colors text-foreground hover:text-gold'
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
          aria-controls='mobile-nav'
        >
          {open ? <HiX size={24} /> : <HiMenu size={24} />}
        </button>
      </nav>
      <AnimatePresence>
        {open && (
          <motion.div
            id='mobile-nav'
            className='lg:hidden overflow-hidden bg-white/95 backdrop-blur-md border-t border-border'
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
          >
            <ul className='px-6 py-6 flex flex-col gap-5'>
              {navLinks.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={`text-base tracking-wide font-medium transition-colors ${pathname === link.href ? 'text-gold' : 'text-foreground-muted hover:text-foreground'}`}>
                    {link.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link href='/contact' className='inline-block mt-2 px-5 py-2 text-sm font-semibold rounded-lg bg-gold text-white hover:bg-gold-light transition-all duration-200'>
                  Get Quote
                </Link>
              </li>
              <li className='pt-2 border-t border-border'>
                <Link href='/admin/login' className='flex items-center gap-2 text-sm text-foreground-muted hover:text-foreground transition-colors'>
                  <HiLockClosed size={14} />
                  Admin
                </Link>
              </li>
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
