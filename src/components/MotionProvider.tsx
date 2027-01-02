'use client';

import { useEffect, type ReactNode } from 'react';
import { markMotionReady } from '@/lib/motion';

/**
 * Tells the motion boot script in layout.tsx that the app has started, so
 * reveal-on-scroll content may stay hidden until it scrolls into view. Motion itself
 * is plain CSS (see "CSS motion" in globals.css) and follows the device's
 * "reduce motion" setting.
 */
export default function MotionProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    markMotionReady();
  }, []);

  return children;
}
