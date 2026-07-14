'use client';

import { useAuth } from '@/lib/auth-context';
import { db } from '@/lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';

export default function AdminGuard({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [checkingAdmin, setCheckingAdmin] = useState(true);
  const [hasAdminAccess, setHasAdminAccess] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/admin/login');
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (loading) return;

    if (!user) {
      setCheckingAdmin(false);
      setHasAdminAccess(false);
      return;
    }

    let cancelled = false;

    const verifyAdminAccess = async () => {
      setCheckingAdmin(true);
      try {
        const tokenResult = await user.getIdTokenResult();
        if (tokenResult.claims.admin === true) {
          if (!cancelled) {
            setHasAdminAccess(true);
          }
          return;
        }

        try {
          const adminDoc = await getDoc(doc(db, 'admins', user.uid));
          if (!cancelled) {
            setHasAdminAccess(adminDoc.exists());
          }
        } catch (err) {
          // When rules deny reading admins/{uid}, treat as non-admin.
          if (!cancelled) {
            const code = (err as { code?: string })?.code;
            setHasAdminAccess(code !== 'permission-denied' ? false : false);
          }
        }
      } finally {
        if (!cancelled) {
          setCheckingAdmin(false);
        }
      }
    };

    verifyAdminAccess();

    return () => {
      cancelled = true;
    };
  }, [user, loading]);

  if (loading || checkingAdmin) {
    return (
      <div className='min-h-screen flex items-center justify-center bg-background'>
        <div className='flex flex-col items-center gap-3'>
          <div className='w-8 h-8 border-2 border-gold border-t-transparent rounded-full animate-spin' />
          <p className='text-xs text-foreground-muted uppercase tracking-widest'>Securing Admin Access</p>
        </div>
      </div>
    );
  }

  if (!user) return null;

  if (!hasAdminAccess) {
    return (
      <div className='min-h-screen flex items-center justify-center bg-background px-6'>
        <div className='max-w-xl w-full rounded-2xl border border-border bg-surface p-8 text-center shadow-lg'>
          <h2 className='font-display text-3xl text-foreground mb-3'>Admin Access Required</h2>
          <p className='text-sm md:text-base text-foreground-muted mb-6'>
            Your account is signed in, but it is not authorized for admin tools yet. Ask an existing admin to grant access in Firebase (`admins/{`uid`}`) or set your `admin` custom claim.
          </p>
          <button
            type='button'
            onClick={() => router.replace('/')}
            className='inline-flex items-center justify-center rounded-lg bg-gold hover:bg-gold-light text-white text-sm font-semibold px-5 py-2.5 transition-colors'
          >
            Back to Website
          </button>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
