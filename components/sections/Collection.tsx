'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { pourTransition } from '@/components/transitions/PourTransition';
import { products, slugs } from '@/lib/products';
import type { Product } from '@/lib/products';
import { Vessel } from '@/components/fluid/Vessel';
import type { VesselHandle } from '@/components/fluid/vessel-registry';
import { requestTiltSlosh } from '@/components/fluid/tilt-slosh';
import { prefersReducedMotion } from '@/lib/reduced-motion';

/**
 * One stroke, three viscosities — the section's key demonstration. A single
 * pointer stroke across the rows pushes an impulse into every live bottle at
 * once; each scent's own slosh spring (fluid-presets `sloshTable`) answers
 * with its own viscosity. On touch, scroll/swipe velocity drives the same
 * impulses instead.
 */
export function Collection() {
  const sectionRef = useRef<HTMLElement>(null);
  const vesselRefs = useRef<(VesselHandle | null)[]>([]);
  const lastPointer = useRef<{ x: number; y: number; t: number } | null>(null);

  // Pointer stroke (mouse + touch-drag over the rows).
  const onPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (prefersReducedMotion()) return;
    const now = performance.now();
    const prev = lastPointer.current;
    lastPointer.current = { x: e.clientX, y: e.clientY, t: now };
    if (!prev) return;
    const dt = Math.max(8, now - prev.t);
    const vx = (e.clientX - prev.x) / dt; // px per ms
    const vy = (e.clientY - prev.y) / dt;
    const speed = Math.abs(vx) + Math.abs(vy);
    if (speed < 0.06) return;
    const k = 2.4;
    for (const handle of vesselRefs.current) {
      // Vertical pointer motion pitches the surface; horizontal rolls it.
      handle?.impulse(vy * k, vx * k);
    }
  };

  const onPointerLeave = () => {
    lastPointer.current = null;
  };

  // Touch: scroll velocity instead of (in addition to) swipe velocity.
  useEffect(() => {
    if (!window.matchMedia('(pointer: coarse)').matches) return;
    let lastY = window.scrollY;
    let lastT = performance.now();
    const onScroll = () => {
      if (prefersReducedMotion()) return;
      const now = performance.now();
      const dt = Math.max(16, now - lastT);
      const dy = window.scrollY - lastY;
      lastY = window.scrollY;
      lastT = now;
      const v = dy / dt;
      if (Math.abs(v) < 0.05) return;
      for (const handle of vesselRefs.current) handle?.impulse(v * 3.2, 0);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <section
      id="collection"
      ref={sectionRef}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      onPointerDown={() => {
        // iOS: tilt-to-slosh permission is requested from this tap.
        void requestTiltSlosh(() => vesselRefs.current);
      }}
      className="section-chapter mx-auto w-full max-w-6xl px-5 py-24 pb-24 sm:px-8 lg:py-36 lg:pb-36"
    >
      <div className="chapter-pin" aria-hidden="true">
        <span className="chapter-pin-label">02 · The collection</span>
      </div>
      <header
        className="chapter-head mb-10 flex flex-wrap items-end justify-between gap-4 pt-5"
        data-reveal
      >
        <div>
          <p className="eyebrow mb-4">02 · The collection</p>
          <h2 className="type-editorial">Three pours</h2>
        </div>
        <p className="max-w-xs type-body text-paper-dim">
          Draw one line through all three. Then choose a name, and the screen fills with it
          before the page does.
        </p>
      </header>

      <div className="flex flex-col gap-3">
        {slugs.map((slug, i) => (
          <ScentRow
            key={slug}
            product={products[slug]}
            index={i + 1}
            vesselRef={(h) => {
              vesselRefs.current[i] = h;
            }}
          />
        ))}
      </div>
    </section>
  );
}

export function ScentRow({
  product,
  index,
  vesselRef,
}: {
  product: Product;
  index: number;
  vesselRef?: (h: VesselHandle | null) => void;
}) {
  const router = useRouter();

  const onClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    void pourTransition({
      origin: e.currentTarget,
      color: product.accent,
      navigate: () => router.push(`/collection/${product.slug}`),
    });
  };

  return (
    <a
      href={`/collection/${product.slug}`}
      onClick={onClick}
      data-cursor="pour"
      data-cursor-label="Pour"
      data-reveal
      className="scent-row"
      style={{ '--wash': product.wash, '--accent': product.accent } as React.CSSProperties}
    >
      <span className="scent-wash" aria-hidden="true" />
      <div className="relative flex items-center gap-5 px-4 py-6 sm:gap-8 sm:px-7 sm:py-8">
        <span className="hidden w-10 shrink-0 font-mono text-sm tracking-[0.05em] text-paper-dim sm:block">
          0{index}
        </span>
        {/* Live bottle slot — sized by the same .vessel box the flat fallback
            uses, so the row layout never changes. */}
        <Vessel
          ref={vesselRef}
          aria-hidden="true"
          options={{
            slug: product.slug,
            variant: 'collection',
            concentration: product.concentration,
            accent: product.accent,
          }}
          className="vessel shrink-0"
        />

        <div className="min-w-0">
          <h3 className="type-heading">{product.name}</h3>
          {/* phase-1 defect: taglines must wrap, not truncate, at 390px */}
          <p className="mt-2 type-body text-paper-dim">{product.tagline}</p>
        </div>

        {/* Fixed column widths: "Extrait de parfum" is wider than "Eau de
            parfum" and used to push Amber's columns left. All three rows now
            share the same grid template, so the columns line up. */}
        <dl className="eyebrow ml-auto hidden shrink-0 grid-cols-[9.5rem_5rem_4.5rem] gap-x-8 text-right lg:grid">
          <div className="whitespace-nowrap">
            <dt>Concentration</dt>
            <dd className="mt-1 normal-case type-data text-paper">{product.concentration}</dd>
          </div>
          <div className="whitespace-nowrap">
            <dt>Size</dt>
            <dd className="mt-1 normal-case type-data text-paper">{product.volume}</dd>
          </div>
          <div className="whitespace-nowrap">
            <dt>Price</dt>
            <dd className="mt-1 normal-case type-data text-paper">${product.price}</dd>
          </div>
        </dl>

        <p className="type-data ml-auto shrink-0 text-right text-paper-dim lg:hidden">
          ${product.price} · {product.volume}
        </p>
      </div>
    </a>
  );
}
