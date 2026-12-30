'use client';

import { useEffect, useState } from 'react';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '@/lib/firebase';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { HiArrowLeft, HiLockClosed } from 'react-icons/hi';
import { useAuth } from '@/lib/auth-context';

export default function AdminLoginPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!authLoading && user) {
      router.replace('/admin');
    }
  }, [authLoading, user, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (!auth) {
        throw new Error('Firebase auth is not configured');
      }
      await signInWithEmailAndPassword(auth, email, password);
      router.replace('/admin');
    } catch {
      setError('Invalid email or password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Navbar />
      <main id='main-content' tabIndex={-1} className='relative min-h-screen overflow-hidden bg-background px-6 pt-24 pb-16 focus:outline-none'>
        <div className='pointer-events-none absolute inset-0 opacity-70'>
          <div className='absolute -top-24 -left-12 h-72 w-72 rounded-full bg-gold/10 blur-3xl' />
          <div className='absolute -bottom-24 -right-8 h-72 w-72 rounded-full bg-stone/10 blur-3xl' />
        </div>

        <div className='relative mx-auto flex min-h-[calc(100vh-10rem)] w-full max-w-md items-center'>
          <div className='w-full'>
            {/* Back link */}
            <Link href='/' className='inline-flex items-center gap-2 text-xs text-foreground-muted hover:text-gold transition-colors uppercase tracking-widest mb-8'>
              <HiArrowLeft size={14} />
              Back to Site
            </Link>

            {/* Logo */}
            <div className='flex items-center gap-3 mb-8'>
              <span className='h-11 w-11 rounded-xl bg-linear-to-br from-stone to-gold flex items-center justify-center text-white font-bold font-display text-base shadow-md'>◆</span>
              <div>
                <p className='font-display text-xl font-semibold'>World of Stone</p>
                <p className='text-xs text-foreground-muted uppercase tracking-widest'>Admin Portal</p>
              </div>
            </div>

            {/* Card */}
            <div className='border border-border bg-surface/95 backdrop-blur-sm p-8 rounded-2xl shadow-xl'>
              <div className='mb-6 flex items-center justify-between gap-3'>
                <h1 className='font-display text-3xl font-semibold leading-none'>Sign In</h1>
                <span className='inline-flex h-9 w-9 items-center justify-center rounded-full border border-border text-gold'>
                  <HiLockClosed size={16} />
                </span>
              </div>
              <p className='text-sm text-foreground-muted mb-6'>Secure access for World of Stone administrators.</p>

              {error && (
                <div role='alert' className='mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700'>
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className='space-y-4'>
                <div>
                  <label htmlFor='admin-email' className='text-xs font-semibold uppercase tracking-wider text-foreground-muted mb-2 block'>
                    Email
                  </label>
                  <input
                    id='admin-email'
                    type='email'
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    autoComplete='email'
                    placeholder='you@example.com'
                    className='w-full rounded-lg bg-background border border-border text-foreground text-sm px-4 py-3 focus:outline-none focus:border-gold placeholder-foreground-muted/50 transition-colors'
                  />
                </div>

                <div>
                  <label htmlFor='admin-password' className='text-xs font-semibold uppercase tracking-wider text-foreground-muted mb-2 block'>
                    Password
                  </label>
                  <input
                    id='admin-password'
                    type='password'
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    autoComplete='current-password'
                    placeholder='••••••••'
                    className='w-full rounded-lg bg-background border border-border text-foreground text-sm px-4 py-3 focus:outline-none focus:border-gold placeholder-foreground-muted/50 transition-colors'
                  />
                </div>

                <button
                  type='submit'
                  disabled={loading}
                  className='w-full rounded-lg py-3 bg-gold hover:bg-gold-light text-white font-semibold text-sm tracking-wider uppercase transition-colors mt-2 disabled:opacity-60'
                >
                  {loading ? 'Signing in...' : 'Sign In'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
