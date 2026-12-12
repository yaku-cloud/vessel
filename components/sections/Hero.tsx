'use client';

import { useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';
import { prefersReducedMotion } from '@/lib/reduced-motion';
import { FluidCanvas } from '@/components/fluid/FluidCanvas';
import { heroPreset } from '@/components/fluid/fluid-presets';
import { Vessel } from '@/components/fluid/Vessel';
import type { VesselHandle } from '@/components/fluid/vessel-registry';
import { requestTiltSlosh } from '@/components/fluid/tilt-slosh';
import { useMagnetic } from '@/components/ui/useMagnetic';
import { products } from '@/lib/products';

// cubic-bezier(0.22, 1, 0.36, 1) — the house reveal ease, as a GSAP function
// ease (CustomEase not registered).
function bezierEase(x1: number, y1: number, x2: number, y2: number) {
  return (t: number) => {
    let u = t;
    for (let i = 0; i < 8; i++) {
      const mu = 1 - u;
      const x = 3 * mu * mu * u * x1 + 3 * mu * u * u * x2 + u * u * u - t;
      const dx = 3 * mu * mu * x1 + 6 * mu * u * (x2 - x1) + 3 * u * u * (1 - x2);
      if (Math.abs(x) < 1e-5 || dx === 0) break;
      u -= x / dx;
    }
    const mu = 1 - u;
    return 3 * mu * mu * u * y1 + 3 * mu * u * u * y2 + u * u * u;
  };
}

const LIQUID_EASE = bezierEase(0.22, 1, 0.36, 1);

const GRAIN_URI =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E";

// Glyph-shaped ink halo, tuned per type size. Stacked blurs: tight core +
// wide feather. No rectangular edge exists — the dark is the letterform's
// own blurred silhouette.
const HALO_SHADOW_MEGA = '0 0 10px rgba(14,13,12,0.995), 0 0 60px rgba(14,13,12,0.585)';
const HALO_SHADOW_BODY = '0 0 4px rgba(14,13,12,0.9), 0 0 16px rgba(14,13,12,0.6)';

// #33 — feathered backdrop veils (two, not one: LOW behind subhead+CTA, HIGH
// behind the eyebrow). brightness(0.55) pulls bloom skyward exposure down to
// the AA floor; the mask feather is a fixed pixel number (120px desktop /
// 60px mobile along the gradient ray) so no rectangular, elliptical, or band
// edge can appear. Full exact spec values — only the breadth of placement is
// adjusted if the measured number misses.
const VEIL_CSS = `
.hero-veil {
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  -webkit-backdrop-filter: brightness(0.55) saturate(1.15) blur(2px);
  backdrop-filter: brightness(0.55) saturate(1.15) blur(2px);
  -webkit-mask-image: radial-gradient(ellipse 50% 50% at 50% 50%,
    #000 0, #000 calc(100% - 120px), transparent 100%);
  mask-image: radial-gradient(ellipse 50% 50% at 50% 50%,
    #000 0, #000 calc(100% - 120px), transparent 100%);
}
@media (max-width: 767px) {
  .hero-veil {
    -webkit-mask-image: radial-gradient(ellipse 50% 50% at 50% 50%,
      #000 0, #000 calc(100% - 60px), transparent 100%);
    mask-image: radial-gradient(ellipse 50% 50% at 50% 50%,
      #000 0, #000 calc(100% - 60px), transparent 100%);
  }
}
`;

function Word({ letters, attr }: { letters: string; attr: string }) {
  return (
    <span className="inline-block whitespace-nowrap">
      {Array.from(letters).map((ch, i) => (
        <span
          key={i}
          {...{ [attr]: true }}
          className="hero-glyph inline-block will-change-[transform,opacity,filter]"
          style={{ opacity: 0 }}
        >
          {ch}
        </span>
      ))}
    </span>
  );
}

export function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  const h1Ref = useRef<HTMLHeadingElement>(null);
  const vesselRef = useRef<VesselHandle>(null);
  const lastPointer = useRef<{ x: number; y: number; t: number } | null>(null);
  const ctaMagnet = useMagnetic<HTMLSpanElement>(80);

  // Stirring nearby tips and sloshes the hero bottle: pointer velocity in the
  // hero becomes an impulse on its slosh spring, weighted by proximity to the
  // bottle's box. The slot itself is pointer-events:none, so every stroke
  // still reaches the fluid underneath.
  const onHeroPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (prefersReducedMotion()) return;
    const now = performance.now();
    const prev = lastPointer.current;
    lastPointer.current = { x: e.clientX, y: e.clientY, t: now };
    if (!prev) return;
    const dt = Math.max(8, now - prev.t);
    const vx = (e.clientX - prev.x) / dt;
    const vy = (e.clientY - prev.y) / dt;
    const speed = Math.hypot(vx, vy);
    if (speed < 0.08) return;
    const slot = sectionRef.current?.querySelector<HTMLElement>('[data-hero-vessel]');
    let prox = 0.35;
    if (slot) {
      const r = slot.getBoundingClientRect();
      const cx = Math.max(r.left, Math.min(e.clientX, r.right));
      const cy = Math.max(r.top, Math.min(e.clientY, r.bottom));
      const d = Math.hypot(e.clientX - cx, e.clientY - cy);
      prox = Math.max(0.2, Math.min(1, 1 - d / (Math.max(r.width, r.height) * 1.4)));
    }
    const k = 2.6 * prox;
    vesselRef.current?.impulse(vy * k, vx * k);
  };

  // FIX 4 — letters emerge from the fluid once, on mount. Strict Mode's
  // double-invoke is handled by gsap.context().revert(). Halo letters share
  // the same start time + stagger index, so they move exactly with their
  // live twins. clearProps keeps opacity inline at rest (=1): the SSR seed
  // is 0 (#35), so a full clearProps would fault glyphs back to invisible.
  useLayoutEffect(() => {
    if (prefersReducedMotion()) {
      sectionRef.current
        ?.querySelectorAll<HTMLElement>('[data-hero-char],[data-halo-char]')
        .forEach((el) => {
          el.style.opacity = '1';
        });
      return;
    }
    const root = sectionRef.current;
    if (!root) return;
    const run = gsap.context(() => {
      // Each glyph surfaces from below like a drop leaving the fluid: deep
      // blur, stretched tall, settling to its shape as it clears the surface.
      // The fluid shows first (0.35s), then the line rises letter by letter.
      const from = {
        y: '0.55em',
        scaleY: 1.4,
        opacity: 0,
        filter: 'blur(18px)',
        transformOrigin: '50% 100%',
      };
      const to = {
        y: 0,
        scaleY: 1,
        opacity: 1,
        filter: 'blur(0px)',
        duration: 1.35,
        delay: 0.35,
        stagger: 0.055,
        ease: LIQUID_EASE,
        clearProps: 'transform,filter',
      };
      gsap.fromTo(root.querySelectorAll('[data-hero-char]'), from, to);
      gsap.fromTo(root.querySelectorAll('[data-halo-char]'), from, to);
    }, root);
    return () => run.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      onPointerMove={onHeroPointerMove}
      onPointerDown={() => {
        // iOS: tilt-to-slosh permission is requested from this tap.
        void requestTiltSlosh(() => [vesselRef.current]);
      }}
      className="section-fluid relative min-h-svh overflow-hidden"
    >
      {/* ambient: AUTO splats every ambientInterval so the surface never
          rests on flat ink (open issues #3 / #25). */}
      <FluidCanvas className="absolute inset-0" {...heroPreset} ambient />

      {/* Hero vessel (phase-4.3): right of the headline on desktop, dead
          middle above the copy on mobile — where the layout had a hole.
          pointer-events:none keeps every stroke stirring the fluid; the
          section-level pointermove above tips and sloshes the bottle. */}
      <Vessel
        ref={vesselRef}
        aria-hidden="true"
        data-hero-vessel
        options={{
          slug: 'still',
          variant: 'hero',
          concentration: products.still.concentration,
          accent: products.still.accent,
          refractFrom: () => sectionRef.current?.querySelector('canvas') ?? null,
        }}
        className="pointer-events-none absolute left-1/2 top-[15vh] h-[32vh] w-[46vw] max-w-[210px] -translate-x-1/2 lg:left-auto lg:right-[5vw] lg:top-[13vh] lg:h-[54vh] lg:w-[26vw] lg:max-w-[360px] lg:translate-x-0"
      />

      {/* Glyph-shaped ink halo (#30): the hero copy rendered once behind the
          live copy, glyphs transparent, ink painted only as stacked blurred
          text-shadows — tight core (σ≈10px) + wide feather (σ≈60px) on the
          mega line. The dark follows the letterforms; there is no rectangle,
          ellipse, or scrim edge. Mirrors the live subtree's layout classes
          exactly (same padding, flex, wrapping, max-widths, hairline
          spacing) so alignment is pixel-identical. */}
      <div
        aria-hidden="true"
        className="absolute inset-0 z-[1] pointer-events-none select-none"
        style={{ color: 'transparent' }}
      >
        <div className="flex min-h-svh flex-col justify-end gap-10 px-5 pb-8 pt-32 sm:px-8 lg:px-12">
          <div className="max-w-4xl">
            <p className="eyebrow mb-5" style={{ color: 'transparent' }}>Vessel · Grasse &amp; Lisbon</p>
            <h1 className="text-[clamp(2.9rem,11vw,9.5rem)] leading-[0.84]" style={{ textShadow: HALO_SHADOW_MEGA }}>
              <Word letters="Scent," attr="data-halo-char" />
              <br />
              <span className="italic">
                <Word letters="made" attr="data-halo-char" /> <Word letters="visible." attr="data-halo-char" />
              </span>
            </h1>
          </div>

          <div className="hairline flex flex-wrap items-end justify-between gap-x-8 gap-y-3 pt-4" style={{ borderTopColor: 'transparent' }}>
            <p className="max-w-md text-sm leading-relaxed" style={{ textShadow: HALO_SHADOW_BODY }}>
              Three fragrances, each with the viscosity of the thing it remembers. Draw a line
              through the surface and watch how it settles.
            </p>
            <span className="scroll-cue eyebrow shrink-0" style={{ color: 'transparent', textShadow: HALO_SHADOW_BODY }}>
              ↓ The collection
            </span>
          </div>
        </div>
      </div>

      {/* #31 — grain now sits at section level, OUTSIDE any filter-created
          group, so mix-blend-mode composites against the real surface (fluid
          + halo), never inside an element's own isolated group. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[2]"
        style={{
          opacity: 0.04,
          mixBlendMode: 'overlay',
          backgroundImage: `url("${GRAIN_URI}")`,
        }}
      />

      <div className="relative z-10 flex min-h-svh flex-col justify-end gap-10 px-5 pb-8 pt-32 sm:px-8 lg:px-12 pointer-events-none select-none">
        <style>{VEIL_CSS}</style>
        <div className="max-w-4xl">
          {/* #33 — Layer HIGH behind the eyebrow only. The wrapper hugs the
              text (w-fiT + compensating negative margins keep the text pixel-
              identical), so the veil ellipse centers on the glyphs instead of
              the 448px column; the 120px feather needs that grown box. */}
          <div className="relative w-fit px-30 -mx-30 py-3 -mt-3 mb-2">
            <span aria-hidden="true" className="hero-veil" />
            <p
              className="eyebrow relative z-[1]"
              style={{ textShadow: '0 0 12px rgba(14,13,12,0.55), 0 0 28px rgba(14,13,12,0.35)' }}
            >
              Vessel · Grasse &amp; Lisbon
            </p>
          </div>
          <h1
            ref={h1Ref}
            className="text-[clamp(2.9rem,11vw,9.5rem)] leading-[0.84]"
            style={{
              filter:
                'drop-shadow(0 0 60px rgba(99,41,56,0.55)) drop-shadow(0 4px 16px rgba(14,13,12,0.55))',
            }}
          >
            <Word letters="Scent," attr="data-hero-char" />
            <br />
            <span className="italic text-paper/90">
              <Word letters="made" attr="data-hero-char" /> <Word letters="visible." attr="data-hero-char" />
            </span>
          </h1>
        </div>

        {/* #33 — Layer LOW behind subhead + CTA: one veil per text, same filter
            and mask; each wrapper hugs its glyphs so the feather covers the
            letters rather than empty flex space. Neither veil may overlap h1. */}
        <div className="hairline flex flex-wrap items-end justify-between gap-x-8 gap-y-3 pt-4">
          <div className="relative w-fit px-30 -mx-30 py-6 -my-6">
            <span aria-hidden="true" className="hero-veil" />
            <p
              className="relative z-[1] max-w-md text-sm leading-relaxed text-paper-dim"
              style={{
                filter:
                  'drop-shadow(0 0 24px rgba(99,41,56,0.4)) drop-shadow(0 2px 8px rgba(14,13,12,0.5))',
              }}
            >
              Three fragrances, each with the viscosity of the thing it remembers. Draw a line
              through the surface and watch how it settles.
            </p>
          </div>
          <span ref={ctaMagnet} className="relative w-fit inline-block px-30 -mx-30 py-8 -my-8">
            <span aria-hidden="true" className="hero-veil" />
            <a
              href="#collection"
              data-cursor="pour"
              className="scroll-cue eyebrow relative z-[1] shrink-0 text-paper/70 transition-colors hover:text-paper pointer-events-auto"
              style={{
                filter:
                  'drop-shadow(0 0 24px rgba(99,41,56,0.4)) drop-shadow(0 2px 8px rgba(14,13,12,0.5))',
              }}
            >
              ↓ The collection
            </a>
          </span>
        </div>
      </div>
      {/* #35 — no-JS fallback: SSR glyphs are seeded opacity 0; reveal them. */}
      <noscript>
        <style>{`.hero-glyph { opacity: 1 !important; }`}</style>
      </noscript>
    </section>
  );
}
