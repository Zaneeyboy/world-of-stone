'use client';

import { useRef, type CSSProperties, type HTMLAttributes, type ReactNode, type RefObject } from 'react';
import { motionVars, useRevealOnView, type MotionVarsInput } from '@/lib/motion';

type RevealTag = 'div' | 'article' | 'section' | 'p' | 'li' | 'ul';

type RevealProps = HTMLAttributes<HTMLElement> &
  Pick<MotionVarsInput, 'x' | 'y' | 'scale' | 'duration' | 'delay' | 'ease'> & {
    as?: RevealTag;
    children?: ReactNode;
    /**
     * `rise` (default): fades and slides in. `pop`: a short scale bounce on content that is
     * already visible. `group`: reveals its `data-reveal-item` children, each with its own
     * delay, when the group scrolls into view (framer's staggerChildren).
     */
    effect?: 'rise' | 'pop' | 'group';
    /** IntersectionObserver rootMargin; framer's `viewport.margin`. */
    margin?: string;
    /** IntersectionObserver threshold (0 = any part visible). */
    threshold?: number;
  };

/**
 * Reveal-on-scroll without framer-motion. Content is only hidden while `html.js-motion`
 * is set and the visitor has not asked to reduce motion, so it always shows if
 * JavaScript fails or motion is off. See "CSS motion" in globals.css.
 */
export default function Reveal({ as = 'div', children, effect = 'rise', margin, threshold, x, y, scale, duration, delay, ease, style, ...rest }: RevealProps) {
  const ref = useRef<HTMLElement | null>(null);
  useRevealOnView(ref, { rootMargin: margin, threshold });

  const vars = motionVars({ x, y, scale, duration, delay, ease });
  const merged: CSSProperties = style ? { ...vars, ...style } : vars;

  const Tag = as as 'div';
  const marker = effect === 'group' ? { 'data-reveal-group': '' } : { 'data-reveal': effect };

  return (
    <Tag {...rest} {...marker} ref={ref as RefObject<HTMLDivElement | null>} style={merged}>
      {children}
    </Tag>
  );
}
