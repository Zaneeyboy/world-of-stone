'use client';

import { useEffect } from 'react';

/** Registers /sw.js in production so the site can be installed and the showroom works on weak signal. */
export default function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js').catch(() => {
      // Not supported or blocked: the site works the same, just without the saved copy.
    });
  }, []);
  return null;
}
