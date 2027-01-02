import { useEffect, useState, type CSSProperties, type RefObject } from 'react';
import { useReducedMotion } from '@/lib/useReducedMotion';

/**
 * Small CSS motion toolkit for the public site (replaces framer-motion).
 * The keyframes and classes live in `src/app/globals.css` under "CSS motion".
 */

/** Same curves framer-motion used, so timings feel the same. */
export const EASE = {
  /** framer's default for a tween with a set duration */
  inOut: 'cubic-bezier(0.42, 0, 0.58, 1)',
  out: 'cubic-bezier(0, 0, 0.58, 1)',
  /** framer's default for opacity with no transition set */
  soft: 'cubic-bezier(0.25, 0.1, 0.35, 1)',
} as const;

export type MotionVarsInput = {
  /** Start offset, in px, for entrances. */
  x?: number;
  y?: number;
  scale?: number;
  /** ms */
  duration?: number;
  /** ms */
  delay?: number;
  ease?: string;
  /** End offset, in px, for exits. */
  exitX?: number;
  exitY?: number;
  exitScale?: number;
  /** ms, defaults to duration */
  exitDuration?: number;
};

/** Turns motion settings into the CSS custom properties the motion classes read. */
export function motionVars({ x, y, scale, duration, delay, ease, exitX, exitY, exitScale, exitDuration }: MotionVarsInput): CSSProperties {
  const vars: Record<string, string> = {};
  if (x !== undefined) vars['--wos-x'] = `${x}px`;
  if (y !== undefined) vars['--wos-y'] = `${y}px`;
  if (scale !== undefined) vars['--wos-scale'] = String(scale);
  if (duration !== undefined) vars['--wos-duration'] = `${duration}ms`;
  if (delay !== undefined) vars['--wos-delay'] = `${delay}ms`;
  if (ease !== undefined) vars['--wos-ease'] = ease;
  if (exitX !== undefined) vars['--wos-exit-x'] = `${exitX}px`;
  if (exitY !== undefined) vars['--wos-exit-y'] = `${exitY}px`;
  if (exitScale !== undefined) vars['--wos-exit-scale'] = String(exitScale);
  if (exitDuration !== undefined) vars['--wos-exit-duration'] = `${exitDuration}ms`;
  return vars as CSSProperties;
}

/** Called once the app has started, so the boot script keeps reveal animations on. */
export function markMotionReady() {
  window.__wosMotionReady = true;
  // React can reset <html> attributes in development; put the class back unless the
  // boot script already gave up and showed everything.
  if (!window.__wosMotionExpired) document.documentElement.classList.add('js-motion');
}

/**
 * Marks the element with `data-revealed` the first time it scrolls into view.
 * Writes the attribute straight to the DOM, so revealing costs no React render.
 */
export function useRevealOnView(ref: RefObject<HTMLElement | null>, { rootMargin = '0px', threshold = 0 }: { rootMargin?: string; threshold?: number } = {}) {
  useEffect(() => {
    const node = ref.current;
    if (!node || node.hasAttribute('data-revealed')) return;

    if (typeof IntersectionObserver === 'undefined') {
      node.setAttribute('data-revealed', '');
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          node.setAttribute('data-revealed', '');
          observer.disconnect();
        }
      },
      { rootMargin, threshold },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref, rootMargin, threshold]);
}

/**
 * Keeps something mounted for `exitMs` after `open` turns false, so it can play an exit
 * animation (the job AnimatePresence did). With reduced motion it unmounts at once.
 */
export function usePresence(open: boolean, exitMs: number) {
  const reducedMotion = useReducedMotion();
  const [prevOpen, setPrevOpen] = useState(open);
  const [exiting, setExiting] = useState(false);

  if (open !== prevOpen) {
    setPrevOpen(open);
    setExiting(!open && !reducedMotion);
  }

  useEffect(() => {
    if (!exiting) return;
    const timer = window.setTimeout(() => setExiting(false), exitMs);
    return () => window.clearTimeout(timer);
  }, [exiting, exitMs]);

  return { present: open || exiting, exiting };
}

/**
 * Shows `value` until the old content has played its exit, then swaps to the new one
 * (AnimatePresence mode="wait"). `entering` turns true after the first swap, for
 * places that should not animate on first load.
 */
export function useSwapAfterExit<T>(value: T, exitMs: number) {
  const reducedMotion = useReducedMotion();
  const [shown, setShown] = useState(value);
  const [swaps, setSwaps] = useState(0);
  const leaving = !reducedMotion && !Object.is(shown, value);

  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(() => {
      setShown(value);
      setSwaps((count) => count + 1);
    }, exitMs);
    return () => window.clearTimeout(timer);
  }, [leaving, value, exitMs]);

  return { shown: reducedMotion ? value : shown, leaving, entering: swaps > 0 };
}
