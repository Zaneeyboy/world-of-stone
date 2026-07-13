'use client';

import { useState } from 'react';
import { signOut } from 'firebase/auth';
import { useRouter } from 'next/navigation';
import { auth } from '@/lib/firebase';
import { useAuth } from '@/lib/auth-context';
import AdminGuard from '@/components/AdminGuard';
import AdminSidebar from './AdminSidebar';
import { MobileBottomNav } from './MobileBottomNav';
import { HiMenu, HiLogout } from 'react-icons/hi';

interface Props {
  title: string;
  children: React.ReactNode;
}

export default function AdminShell({ title, children }: Props) {
  return (
    <AdminGuard>
      <ShellInner title={title}>{children}</ShellInner>
    </AdminGuard>
  );
}

function ShellInner({ title, children }: Props) {
  const { user } = useAuth();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await signOut(auth);
    router.replace('/admin/login');
  };

  return (
    <div className='min-h-screen bg-admin-bg'>
      <AdminSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Content area — offset by sidebar width on desktop */}
      <div className='lg:pl-56'>
        {/* Top bar */}
        <header className='admin-topbar sticky top-0 z-30 h-16 flex items-center justify-between px-6 shrink-0'>
          <div className='flex items-center gap-3'>
            <button
              onClick={() => setSidebarOpen(true)}
              className='lg:hidden min-w-12 min-h-12 flex items-center justify-center text-admin-text-primary hover:text-admin-accent-primary transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-admin-accent-primary rounded'
              aria-label='Open menu'
            >
              <HiMenu size={20} />
            </button>
            <h1 className='font-display text-lg font-semibold text-admin-text-primary'>{title}</h1>
          </div>
          <div className='flex items-center gap-4'>
            <span className='text-xs text-admin-text-tertiary hidden sm:block truncate max-w-50'>{user?.email}</span>
            <button
              onClick={handleLogout}
              className='flex items-center justify-center gap-2 px-3 py-2 min-h-10 border border-admin-border hover:border-admin-accent-danger text-admin-text-primary hover:text-admin-accent-danger text-xs transition-all duration-200 rounded hover:bg-admin-accent-danger-light focus:outline-none focus:ring-2 focus:ring-admin-accent-primary'
            >
              <HiLogout size={14} />
              <span className='hidden sm:inline'>Sign Out</span>
            </button>
          </div>
        </header>

        {/* Page content */}
        <main className='bg-admin-bg px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-8'>{children}</main>
      </div>

      {/* Mobile Bottom Navigation */}
      <MobileBottomNav />
    </div>
  );
}
