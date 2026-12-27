'use client';

import { MotionConfig } from 'framer-motion';
import type { ReactNode } from 'react';

/**
 * Makes every framer-motion animation on the site follow the phone or computer's
 * "reduce motion" setting: things still fade, but nothing slides, zooms or flies in.
 */
export default function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion='user'>{children}</MotionConfig>;
}
