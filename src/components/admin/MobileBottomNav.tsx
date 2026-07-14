'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { HiViewGrid, HiCollection, HiUserGroup, HiCurrencyDollar, HiClipboardList, HiPencilAlt } from 'react-icons/hi';

const navItems = [
  {
    path: '/admin',
    label: 'Dashboard',
    icon: HiViewGrid,
  },
  {
    path: '/admin/products',
    label: 'Products',
    icon: HiCollection,
  },
  {
    path: '/admin/blog',
    label: 'Blog',
    icon: HiPencilAlt,
  },
  {
    path: '/admin/leads',
    label: 'Leads',
    icon: HiUserGroup,
  },
  {
    path: '/admin/invoices',
    label: 'Invoices',
    icon: HiCurrencyDollar,
  },
  {
    path: '/admin/jobs',
    label: 'Jobs',
    icon: HiClipboardList,
  },
];

export const MobileBottomNav: React.FC = () => {
  const pathname = usePathname();

  return (
    <nav className='fixed inset-x-0 bottom-0 z-60 border-t border-admin-border-subtle bg-admin-surface/95 shadow-lg backdrop-blur-md lg:hidden' role='navigation' aria-label='Admin mobile navigation'>
      <div className='mx-auto grid h-15 w-full max-w-screen-sm grid-cols-6 items-center pb-[max(0.2rem,env(safe-area-inset-bottom))]'>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.path || pathname.startsWith(item.path + '/');

          return (
            <Link
              key={item.path}
              href={item.path}
              className={`flex h-full min-w-0 flex-col items-center justify-center gap-0.5 px-0.5 text-[10px] font-medium leading-tight transition-colors focus:outline-none focus:ring-2 focus:ring-admin-accent-primary focus:ring-offset-2 ${
                isActive ? 'border-b-2 text-admin-accent-primary' : 'text-admin-text-secondary hover:text-admin-text-primary'
              }`}
              style={{
                borderBottomColor: isActive ? 'var(--admin-accent-primary)' : 'transparent',
              }}
              title={item.label}
              aria-label={item.label}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon className='h-4.5 w-4.5' />
              <span className='w-full truncate px-0.5 text-center'>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
};

MobileBottomNav.displayName = 'MobileBottomNav';
