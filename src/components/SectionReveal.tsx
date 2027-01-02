'use client';

import type { ReactNode } from 'react';
import Reveal from './Reveal';

type SectionRevealProps = {
  children: ReactNode;
  className?: string;
  delayMs?: number;
  yOffset?: number;
};

/**
 * Fades a section in as it scrolls into view. People whose device is set to reduce
 * motion see it straight away, and it never stays hidden if JavaScript fails.
 */
export default function SectionReveal({ children, className = '', delayMs = 0, yOffset = 20 }: SectionRevealProps) {
  return (
    <Reveal className={className} y={yOffset} delay={delayMs} duration={700} ease='cubic-bezier(0, 0, 0.2, 1)' margin='0px 0px -10% 0px' threshold={0.15}>
      {children}
    </Reveal>
  );
}
