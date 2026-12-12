'use client';

import { useLayoutEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { prefersReducedMotion } from '@/lib/reduced-motion';

gsap.registerPlugin(ScrollTrigger);

const LIQUID = 'power3.out';

/**
 * Home-page scroll story (phase-4.4), all ScrollTrigger-driven and fully
 * bypassed under prefers-reduced-motion (elements stay visible):
 *  - scroll-linked reveals for Manifesto / Collection / Atelier (`data-reveal`)
 *  - one glass drop falls out of the hero and splashes into the pool behind
 *    the Manifesto (markup lives in Manifesto.tsx; this only drives it)
 * The Atelier's pin + four-state fill owns its own trigger inside Atelier.tsx,
 * because it needs the vessel handle.
 */
export function HomeMotion() {
  useLayoutEffect(() => {
    if (prefersReducedMotion()) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;

    const ctx = gsap.context(() => {
      // ── Reveals ────────────────────────────────────────────
      const reveals = gsap.utils.toArray<HTMLElement>('[data-reveal]');
      if (reveals.length) {
        gsap.set(reveals, { opacity: 0, y: 26 });
        ScrollTrigger.batch(reveals, {
          start: 'top 86%',
          once: true,
          onEnter: (batch) => {
            gsap.to(batch, {
              opacity: 1,
              y: 0,
              duration: 0.8,
              stagger: 0.09,
              ease: LIQUID,
              overwrite: true,
            });
          },
        });
      }

      // ── The drop + splash + pool ───────────────────────────
      const drop = document.querySelector<HTMLElement>('[data-drop]');
      const splash = document.querySelector<HTMLElement>('[data-splash]');
      const pool = document.querySelector<HTMLElement>('[data-pool]');
      const manifesto = document.querySelector<HTMLElement>('#manifesto');
      if (drop && manifesto) {
        if (pool) gsap.set(pool, { opacity: 0 });
        if (splash) gsap.set(splash, { opacity: 0, scale: 0 });

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: manifesto,
            start: 'top bottom',
            end: 'top 25%',
            scrub: 0.5,
          },
        });
        // fall from the hero's bottom edge into the manifesto's pool
        tl.fromTo(drop, { y: -170, opacity: 0 }, { y: 34, opacity: 1, ease: 'none', duration: 0.72 }, 0);
        if (pool) tl.to(pool, { opacity: 1, ease: 'none', duration: 0.5 }, 0.45);
        // impact: the drop is absorbed, the splash ring blooms out
        tl.to(drop, { opacity: 0, scale: 0.4, ease: 'power1.in', duration: 0.1 }, 0.74);
        if (splash) {
          tl.to(splash, { opacity: 1, scale: 1, ease: 'none', duration: 0.08 }, 0.76);
          tl.to(splash, { opacity: 0, scale: 9, ease: 'power2.out', duration: 0.24 }, 0.84);
        }
        if (pool) tl.to(pool, { opacity: 1, ease: 'none', duration: 0.1 }, 0.85);
      }
    });

    return () => ctx.revert();
  }, []);

  return null;
}
