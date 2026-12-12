'use client';

import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { prefersReducedMotion, useReducedMotion } from '@/lib/reduced-motion';
import { Vessel } from '@/components/fluid/Vessel';
import type { VesselHandle } from '@/components/fluid/vessel-registry';
import { products } from '@/lib/products';

gsap.registerPlugin(ScrollTrigger);

const stages = [
  {
    stage: 'Sourcing',
    time: 'Seasonal',
    body: 'Orris butter from three growers in Tuscany, kelp off the Breton coast, labdanum from Spanish rock rose. Nothing arrives unless we can name where it grew.',
  },
  {
    stage: 'Tincture',
    time: '12–90 days',
    body: 'Resins and mosses are dissolved cold and left alone. Heat would shorten this to an afternoon and cost the base its patience.',
  },
  {
    stage: 'Rest',
    time: '6 weeks–3 months',
    body: 'Bottled, then parked. A perfume that has not rested smells like three separate arguments for the first hour on skin.',
  },
];

/**
 * Phase-4.4 — the Atelier pins while a vessel fills through four visual
 * states: sourcing → tincture → rest → sealed (the cap drops on; the fourth
 * state has no text). ScrollTrigger scrub, no new copy. Reduced motion: no
 * pin, no scrub — a settled bottle beside the stages.
 */
export function Atelier() {
  const sectionRef = useRef<HTMLElement>(null);
  const vesselRef = useRef<VesselHandle>(null);
  const reduce = useReducedMotion();
  const amber = products.amber;

  useLayoutEffect(() => {
    if (prefersReducedMotion()) return;
    const section = sectionRef.current;
    if (!section) return;

    const ctx = gsap.context(() => {
      const proxy = { fill: 0.16, cap: 1 };
      const apply = () => {
        vesselRef.current?.setFill(proxy.fill);
        vesselRef.current?.setCapLift(proxy.cap);
      };
      apply();

      const items = gsap.utils.toArray<HTMLElement>('[data-stage]');
      gsap.set(items, { opacity: 0.34 });

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: '+=2400',
          pin: true,
          scrub: 0.6,
          anticipatePin: 1,
        },
      });

      // State 1 — sourcing: a shallow pour, first stage lit.
      tl.to(proxy, { fill: 0.36, duration: 1, ease: 'none', onUpdate: apply }, 0);
      tl.to(items[0], { opacity: 1, duration: 0.35, ease: 'none' }, 0);
      // State 2 — tincture: the colour deepens.
      tl.to(proxy, { fill: 0.64, duration: 1, ease: 'none', onUpdate: apply }, 1);
      tl.to(items[0], { opacity: 0.34, duration: 0.35, ease: 'none' }, 1);
      tl.to(items[1], { opacity: 1, duration: 0.35, ease: 'none' }, 1);
      // State 3 — rest: nearly full.
      tl.to(proxy, { fill: 0.9, duration: 1, ease: 'none', onUpdate: apply }, 2);
      tl.to(items[1], { opacity: 0.34, duration: 0.35, ease: 'none' }, 2);
      tl.to(items[2], { opacity: 1, duration: 0.35, ease: 'none' }, 2);
      // State 4 — sealed: the cap drops on. No text, by design.
      tl.to(proxy, { fill: 1, duration: 0.55, ease: 'none', onUpdate: apply }, 3);
      tl.to(proxy, { cap: 0, duration: 0.65, ease: 'power2.in', onUpdate: apply }, 3.15);
      tl.to(items[2], { opacity: 0.55, duration: 0.35, ease: 'none' }, 3);
      // Hold the sealed state for a beat before the pin releases.
      tl.to({}, { duration: 0.7 }, 3.8);
    }, section);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="atelier"
      ref={sectionRef}
      className="section-chapter border-y border-paper/10 bg-ink-raised"
    >
      <div className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8 lg:py-28">
        <div className="chapter-pin" aria-hidden="true">
          <span className="chapter-pin-label">03 · Atelier</span>
        </div>
        <header className="chapter-head mb-10 pt-5" data-reveal>
          <p className="eyebrow">03 · Atelier</p>
        </header>
        <div className="grid gap-12 lg:grid-cols-12">
          <header className="lg:col-span-4" data-reveal>
            <h2 className="text-[clamp(1.8rem,4vw,3rem)] leading-[1.02]">
              Slow work, <span className="italic">on purpose</span>
            </h2>
            <Vessel
              ref={vesselRef}
              aria-hidden="true"
              options={{
                slug: 'amber',
                variant: 'atelier',
                concentration: amber.concentration,
                accent: amber.accent,
                fill: reduce ? 0.7 : 0.16,
                capLift: reduce ? 0 : 1,
              }}
              className="mt-9 h-[280px] w-full max-w-[190px]"
            />
          </header>

          <ol
            className="lg:col-span-8 lg:grid lg:grid-cols-3 lg:gap-8"
            data-reveal
          >
            {stages.map((item) => (
              <li
                key={item.stage}
                data-stage
                className="flex flex-col gap-3 border-t border-paper/10 py-6 first:border-t-0 lg:border-t lg:py-0 lg:first:border-t"
              >
                <h3 className="eyebrow">{item.stage}</h3>
                <p className="font-display text-[clamp(2.6rem,4.6vw,4.4rem)] leading-[0.92] tracking-[-0.02em] text-paper">
                  {item.time}
                </p>
                <p className="mt-2 text-[15px] leading-relaxed text-paper-dim">{item.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
