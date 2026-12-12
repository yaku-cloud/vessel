'use client';

import { useEffect, useRef } from 'react';
import { FluidCanvas } from '@/components/fluid/FluidCanvas';
import type { FluidCanvasHandle } from '@/components/fluid/FluidCanvas';
import { presets } from '@/components/fluid/fluid-presets';
import type { Product } from '@/lib/products';

/**
 * Feathered veil — same intent as the home hero's `.hero-veil` (#33):
 * brightness + an ink tint pull bloom-class dye under the AA floor, and a
 * two-axis mask feather (120px) keeps every edge invisible. Each wrapper
 * hugs its text with w-fit + compensating margins (text stays pixel-
 * identical) and pads exactly the feather width, so the opaque core always
 * covers the glyphs. Phase-1 defect (#27): product-hero text over live
 * ambient dye failed AA without this.
 */
const VEIL_CSS = `
.product-veil {
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  -webkit-backdrop-filter: brightness(0.45) saturate(1.15) blur(2px);
  backdrop-filter: brightness(0.45) saturate(1.15) blur(2px);
  /* Ink tint rides the SAME mask as the backdrop filter, so it feathers
     identically — a soft scrim pool behind the text, never a band. The
     product presets are locked at densityDissipation 0.32, so ambient peaks
     run much brighter than the hero's oxblood; brightness(0.45) alone left
     paper-dim copy below AA there. */
  background: rgba(14, 13, 12, 0.65);
  /* Two-axis feather: opaque core = the box minus 120px on every edge.
     Wrappers pad exactly 120px (px-30/py-30), so the core covers the text
     precisely and the fade lives entirely in the padding — deterministic at
     every box size, unlike a radial calc() feather. */
  -webkit-mask-image:
    linear-gradient(to right, transparent 0, #000 120px, #000 calc(100% - 120px), transparent 100%),
    linear-gradient(to bottom, transparent 0, #000 120px, #000 calc(100% - 120px), transparent 100%);
  -webkit-mask-composite: source-in;
  mask-image:
    linear-gradient(to right, transparent 0, #000 120px, #000 calc(100% - 120px), transparent 100%),
    linear-gradient(to bottom, transparent 0, #000 120px, #000 calc(100% - 120px), transparent 100%);
  mask-composite: intersect;
}
`;

export function ProductHero({ product }: { product: Product }) {
  const sectionRef = useRef<HTMLElement>(null);
  const fluidRef = useRef<FluidCanvasHandle>(null);

  // Re-seed the surface when the hero scrolls back into view after being
  // fully off-screen — the pour arrives with a living fluid, not flat ink.
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    let offscreen = false;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) {
          offscreen = true;
          return;
        }
        if (offscreen) {
          offscreen = false;
          fluidRef.current?.reseed();
        }
      },
      { threshold: 0.05 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <section ref={sectionRef} className="section-fluid relative min-h-svh overflow-hidden">
      <FluidCanvas
        ref={fluidRef}
        key={product.slug}
        ambient
        className="absolute inset-0"
        {...presets[product.slug]}
      />

      <div className="relative z-10 flex min-h-svh flex-col px-5 pb-10 pt-28 sm:px-8 lg:px-12 pointer-events-none select-none">
        <style>{VEIL_CSS}</style>

        {/* Asymmetric layout: facts and the buy link sit small at the top,
            the fluid gets the middle of the screen to itself, and the name
            settles bottom-left — negative space as design. */}
        <div className="hairline type-micro flex items-start justify-between gap-6 border-b-0 pt-4 text-paper-dim">
          <span className="relative w-fit px-30 -mx-30 py-30 -my-30">
            <span aria-hidden="true" className="product-veil" />
            <span className="relative z-[1]">{product.concentration}</span>
          </span>
          <span className="relative w-fit px-30 -mx-30 py-30 -my-30 text-right">
            <span aria-hidden="true" className="product-veil" />
            <span className="relative z-[1] flex flex-col items-end gap-2">
              <span className="type-data text-paper">${product.price} · {product.volume}</span>
              <a
                href="#vessel"
                data-cursor="pour"
                data-cursor-label="Pour"
                className="pointer-events-auto text-paper underline decoration-paper/30 underline-offset-4 transition-colors duration-200 hover:decoration-paper"
              >
                Add to vessel ↓
              </a>
            </span>
          </span>
        </div>

        <div className="flex-1" aria-hidden="true" />

        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
          {/* Title block — one veil hugging the whole stack. */}
          <div className="relative w-fit max-w-full px-30 -mx-30 py-30 -my-30">
            <span aria-hidden="true" className="product-veil" />
            <div className="relative z-[1]">
              <p className="eyebrow mb-4">{product.behaviour}</p>
              <h1 className="type-mega">{product.name}</h1>
              <p className="mt-4 text-lg italic text-paper/80 sm:text-2xl">{product.tagline}</p>
            </div>
          </div>

          {/* Copy fix: "Draw through the surface…". */}
          <div className="relative w-fit px-30 -mx-30 py-30 -my-30 lg:mb-3 lg:text-right">
            <span aria-hidden="true" className="product-veil" />
            <div className="relative z-[1]">
              <p className="type-micro text-paper-dim">{product.family}</p>
              <p className="mt-3 max-w-xs type-body text-paper-dim">
                Draw through the surface. It moves here the way {product.name} moves on skin.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
