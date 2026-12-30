'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

type SectionRevealProps = {
  children: ReactNode;
  className?: string;
  delayMs?: number;
  yOffset?: number;
};

/**
 * Fades a section in as it scrolls into view. People whose device is set to reduce
 * motion see it straight away, handled in CSS so nothing waits on JavaScript.
 */
export default function SectionReveal({ children, className = '', delayMs = 0, yOffset = 20 }: SectionRevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -10% 0px' },
    );

    observer.observe(node);

    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{
        transitionDelay: `${delayMs}ms`,
        transform: isVisible ? 'translateY(0px)' : `translateY(${yOffset}px)`,
        opacity: isVisible ? 1 : 0,
      }}
      className={`section-reveal transition-[opacity,transform] duration-700 ease-out will-change-transform ${className}`}
    >
      {children}
    </div>
  );
}
