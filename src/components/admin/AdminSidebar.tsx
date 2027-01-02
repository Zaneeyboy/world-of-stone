'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { HiViewGrid, HiCollection, HiPhotograph, HiSpeakerphone, HiClipboardList, HiUserGroup, HiChartBar, HiX, HiExternalLink, HiCog } from 'react-icons/hi';
import { getPendingTestimonials, getLeads } from '@/lib/firestore';

const navItems = [
  { href: '/admin', label: 'Dashboard', icon: HiViewGrid, exact: true, soon: false, badge: undefined },
  { href: '/admin/products', label: 'Products', icon: HiCollection, exact: false, soon: false, badge: undefined },
  { href: '/admin/blog', label: 'Blog', icon: HiCollection, exact: false, soon: false, badge: undefined },
  { href: '/admin/leads', label: 'Leads', icon: HiUserGroup, exact: false, soon: false, badge: 'new' },
  { href: '/admin/invoices', label: 'Invoices', icon: HiClipboardList, exact: false, soon: false, badge: undefined },
  { href: '/admin/projects', label: 'Projects', icon: HiPhotograph, exact: false, soon: false, badge: undefined },
  { href: '/admin/testimonials', label: 'Testimonials', icon: HiSpeakerphone, exact: false, soon: false, badge: 'pending' },
  { href: '/admin/promotions', label: 'Promotions', icon: HiSpeakerphone, exact: false, soon: false, badge: undefined },
  { href: '/admin/jobs', label: 'Jobs & Quotes', icon: HiClipboardList, exact: false, soon: false, badge: undefined },
  { href: '/admin/clients', label: 'Clients', icon: HiUserGroup, exact: false, soon: false, badge: undefined },
  { href: '/admin/reports', label: 'Reports', icon: HiChartBar, exact: false, soon: false, badge: undefined },
  { href: '/admin/settings', label: 'Site settings', icon: HiCog, exact: false, soon: false, badge: undefined },
];

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function AdminSidebar({ open, onClose }: Props) {
  const pathname = usePathname();
  const [badgeCounts, setBadgeCounts] = useState<Record<string, number>>({});
  const [loadingBadges, setLoadingBadges] = useState(true);
  // Badge counts refresh every minute while the admin is on screen. They pause when the
  // app is in the background (saves data and battery on the phone) and stop for good
  // if this account isn't allowed to read leads or testimonials.
  useEffect(() => {
    let stopped = false;

    const isDenied = (reason: unknown) => (reason as { code?: string } | undefined)?.code === 'permission-denied';

    const stop = () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
    };

    const fetchBadgeCounts = async () => {
      if (stopped || document.visibilityState === 'hidden') return;
      try {
        const [pendingTestimonialsResult, leadsResult] = await Promise.allSettled([getPendingTestimonials(), getLeads()]);
        if (stopped) return;

        if ((pendingTestimonialsResult.status === 'rejected' && isDenied(pendingTestimonialsResult.reason)) || (leadsResult.status === 'rejected' && isDenied(leadsResult.reason))) {
          setBadgeCounts({});
          stop();
          return;
        }

        const pendingTestimonials = pendingTestimonialsResult.status === 'fulfilled' ? pendingTestimonialsResult.value : [];
        const allLeads = leadsResult.status === 'fulfilled' ? leadsResult.value : [];
        setBadgeCounts({
          pending: pendingTestimonials.length,
          new: allLeads.filter((l) => l.status === 'new').length,
        });
      } catch (error) {
        if (isDenied(error)) {
          setBadgeCounts({});
          stop();
        } else {
          console.error('Failed to fetch badge counts:', error);
        }
      } finally {
        if (!stopped) setLoadingBadges(false);
      }
    };

    function onVisibility() {
      if (document.visibilityState === 'visible') void fetchBadgeCounts();
    }

    const timer = setInterval(fetchBadgeCounts, 60000);
    void fetchBadgeCounts();
    document.addEventListener('visibilitychange', onVisibility);
    return stop;
  }, []);

  return (
    <>
      {/* Mobile overlay */}
      {open && <div className='fixed inset-0 z-40 bg-admin-overlay-bg lg:hidden' onClick={onClose} />}

      {/* Sidebar panel */}
      <aside
        className={`fixed top-0 left-0 z-50 h-screen w-56 bg-linear-to-b from-white to-slate-50 border-r border-admin-border flex flex-col transition-transform duration-200 ease-in-out shadow-[4px_0_24px_rgba(15,23,42,0.08)] lg:shadow-[2px_0_12px_rgba(15,23,42,0.05)] ${
          open ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0`}
      >
        {/* Brand */}
        <div className='h-16 flex items-center justify-between px-5 border-b border-admin-border-subtle bg-white shrink-0'>
          <Link href='/' className='flex items-center gap-2.5 group'>
            <span className='w-7 h-7 rounded-lg bg-linear-to-br from-admin-accent-primary to-admin-accent-primary-dark flex items-center justify-center text-white font-bold text-xs font-display shadow-[0_2px_6px_rgba(199,105,31,0.4)] group-hover:shadow-[0_4px_10px_rgba(199,105,31,0.5)] transition-all duration-200'>
              W
            </span>
            <span className='font-semibold text-sm text-admin-text-primary group-hover:text-admin-accent-primary transition-colors duration-150'>World of Stone</span>
          </Link>
          <button onClick={onClose} className='lg:hidden text-admin-text-primary hover:text-admin-accent-primary transition-colors duration-150' aria-label='Close menu'>
            <HiX size={18} />
          </button>
        </div>

        {/* Nav links */}
        <nav className='flex-1 overflow-y-auto py-5'>
          <p className='px-5 pb-3 text-[10px] font-semibold uppercase tracking-[0.2em] text-admin-text-tertiary'>Navigation</p>
          {navItems.map((item) => {
            const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
            const badgeCount = item.badge ? (badgeCounts[item.badge] ?? 0) : 0;
            const showBadge = !loadingBadges && badgeCount > 0;

            if (item.soon) {
              return (
                <span key={item.href} className='flex items-center gap-3 px-5 py-2.5 text-sm text-admin-text-tertiary cursor-not-allowed select-none'>
                  <item.icon size={15} />
                  <span className='flex-1'>{item.label}</span>
                  <span className='text-[9px] uppercase tracking-wider bg-admin-border text-admin-text-tertiary px-1.5 py-0.5 rounded'>Soon</span>
                </span>
              );
            }

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={`sidebar-nav-item flex items-center gap-3 px-4 py-2.5 text-sm mx-2 rounded-lg transition-colors duration-150 ${active ? 'sidebar-nav-active bg-admin-accent-primary-light text-admin-accent-primary-dark' : 'text-admin-text-primary hover:bg-admin-surface-hover hover:text-admin-text-primary'}`}
              >
                <item.icon size={15} className={active ? 'text-admin-accent-primary' : 'text-admin-text-tertiary'} />
                <span className='flex-1'>{item.label}</span>
                {showBadge && (
                  <span className='inline-flex items-center justify-center min-w-6 h-6 px-1.5 bg-red-100 text-red-700 text-xs font-semibold rounded-full'>{badgeCount > 99 ? '99+' : badgeCount}</span>
                )}
                {active && !showBadge && <span className='w-1.5 h-1.5 rounded-full bg-admin-accent-primary opacity-80' />}
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className='px-5 py-4 border-t border-admin-border shrink-0'>
          <Link href='/' className='flex items-center gap-2 text-xs text-admin-text-primary hover:text-admin-accent-primary transition-colors duration-150'>
            <HiExternalLink size={12} />
            View Live Site
          </Link>
        </div>
      </aside>
    </>
  );
}
