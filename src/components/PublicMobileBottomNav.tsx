'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { HiHome, HiCollection, HiPhotograph, HiInformationCircle, HiPhone } from 'react-icons/hi';

const NAV_ITEMS = [
  { href: '/', label: 'Home', icon: HiHome },
  { href: '/catalog', label: 'Materials', icon: HiCollection },
  { href: '/projects', label: 'Projects', icon: HiPhotograph },
  { href: '/about', label: 'About', icon: HiInformationCircle },
  { href: '/contact', label: 'Contact', icon: HiPhone },
] as const;

export default function PublicMobileBottomNav() {
  const pathname = usePathname();

  const isAdminRoute = pathname?.startsWith('/admin') && pathname !== '/admin/login';
  if (isAdminRoute) return null;

  return (
    <div className='fixed inset-x-0 bottom-0 z-120 pointer-events-none md:hidden'>
      <div className='mx-auto w-full max-w-screen-sm px-1 pb-[max(0.25rem,env(safe-area-inset-bottom))]'>
        <nav aria-label='Public quick navigation' className='pointer-events-auto rounded-xl border border-border bg-white/95 shadow-xl backdrop-blur-md'>
          <ul className='grid grid-cols-5'>
            {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
              const isActive = pathname === href;
              return (
                <li key={href} className='min-w-0'>
                  <Link
                    href={href}
                    className={`flex min-h-13 min-w-0 flex-col items-center justify-center gap-0.5 px-0.5 py-1 text-[9px] font-medium leading-tight transition-colors ${isActive ? 'text-gold' : 'text-foreground-muted'}`}
                  >
                    <Icon size={15} />
                    <span className='w-full truncate text-center'>{label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </div>
  );
}
