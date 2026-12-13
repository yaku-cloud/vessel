'use client';

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { useReducedMotion } from '@/lib/reduced-motion';

/**
 * Scroll-into-view reveal without a motion library (replaces framer-motion's
 * whileInView, ~47 KB gzipped). One IntersectionObserver per element, a CSS
 * transition on opacity/transform, played once. Reduced motion: final state.
 */
export function Reveal({
  as: Tag = 'div',
  from = { opacity: 0, y: 18 },
  delay = 0,
  duration = 0.6,
  amount = 0.4,
  className,
  style,
  children,
  ...rest
}: {
  as?: 'div' | 'span' | 'blockquote';
  from?: { opacity?: number; y?: number; scale?: number };
  delay?: number;
  duration?: number;
  amount?: number;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
} & Record<`data-${string}` | `aria-${string}`, string | number | boolean | undefined>) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || reduce) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: amount }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [amount, reduce]);

  const done = reduce || shown;
  const t = `${done ? 0 : from.y ?? 0}px`;
  const s = done ? 1 : from.scale ?? 1;
  const motion: CSSProperties = {
    opacity: done ? 1 : from.opacity ?? 1,
    transform: `translate3d(0,${t},0) scale(${s})`,
    transition: reduce
      ? 'none'
      : `opacity ${duration}s cubic-bezier(0.22, 1, 0.36, 1) ${delay}s, transform ${duration}s cubic-bezier(0.22, 1, 0.36, 1) ${delay}s`,
  };

  const Comp = Tag as 'div';
  return (
    <Comp ref={ref as React.Ref<HTMLDivElement>} className={className} style={{ ...style, ...motion }} {...rest}>
      {children}
    </Comp>
  );
}
