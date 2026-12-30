import type { ReactNode } from 'react';
import { AuthProvider } from '@/lib/auth-context';

/**
 * Sign-in state lives here, not in the root layout, so the Firebase code (about 680 KB)
 * only loads on admin pages. Public pages never needed it.
 */
export default function AdminRootLayout({ children }: { children: ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>;
}
