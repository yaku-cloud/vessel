'use client';

import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from '@/lib/reduced-motion';

/**
 * Magnetic pull for CTAs: while the pointer is within `radius` px of the
 * element's edge, it leans toward the cursor (max ~10px) and eases back out
 * with exponential smoothing — never a spring. No-op for coarse pointers and
 * prefers-reduced-motion.
 */
export function useMagnetic<T extends HTMLElement>(radius = 80, strength = 0.26) {
  const ref = useRef<T>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (prefersReducedMotion()) return;
    if (window.matchMedia('(pointer: coarse)').matches) return;

    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;
    let raf = 0;
    let running = false;

    const loop = () => {
      cx += (tx - cx) * 0.16;
      cy += (ty - cy) * 0.16;
      if (Math.abs(tx - cx) < 0.05 && Math.abs(ty - cy) < 0.05) {
        cx = tx;
        cy = ty;
        running = false;
        el.style.transform = cx || cy ? `translate3d(${cx}px, ${cy}px, 0)` : '';
        return;
      }
      el.style.transform = `translate3d(${cx.toFixed(2)}px, ${cy.toFixed(2)}px, 0)`;
      raf = requestAnimationFrame(loop);
    };

    const wake = () => {
      if (running) return;
      running = true;
      raf = requestAnimationFrame(loop);
    };

    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const mx = e.clientX - (r.left + r.width / 2);
      const my = e.clientY - (r.top + r.height / 2);
      const reach = radius + Math.max(r.width, r.height) / 2;
      const d = Math.hypot(mx, my);
      const ntx = d < reach ? mx * strength : 0;
      const nty = d < reach ? my * strength : 0;
      if (ntx !== tx || nty !== ty) {
        tx = ntx;
        ty = nty;
        wake();
      }
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      cancelAnimationFrame(raf);
      el.style.transform = '';
    };
  }, [radius, strength]);

  return ref;
}
