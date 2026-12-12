'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import gsap from 'gsap';
import { motion } from 'framer-motion';
import { pourTransition } from '@/components/transitions/PourTransition';
import { prefersReducedMotion, useReducedMotion } from '@/lib/reduced-motion';
import { RippleLink } from '@/components/ui/RippleLink';
import { Vessel } from '@/components/fluid/Vessel';
import { useMagnetic } from '@/components/ui/useMagnetic';
import { requestTiltSlosh } from '@/components/fluid/tilt-slosh';
import type { VesselHandle } from '@/components/fluid/vessel-registry';
import type { Product } from '@/lib/products';

/**
 * Reduced-motion branch is driven by the project's useSyncExternalStore hook
 * (same gate RippleLink/PourTransition use). A plain render-time matchMedia
 * read here would flip the tree between server (false) and client (true)
 * without re-rendering, leaving the SSR motion markup — and its opacity:0
 * inline style — stuck in the DOM.
 */

const STAGGER = 0.12;

/**
 * One grid for the whole page. Every chapter opens with a hairline, carries
 * its index + label in a left rail (cols 1–3) and sets its content on the
 * same edge (cols 4–12), so nothing floats at its own indent. `stacked`
 * gives the content the full width (used by the vessel chapter).
 */
function Chapter({
  index,
  eyebrow,
  label,
  stacked = false,
  id,
  children,
}: {
  id?: string;
  index: string;
  eyebrow: string;
  label: string;
  stacked?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      aria-label={label}
      className="section-chapter mx-auto w-full max-w-6xl scroll-mt-24 px-5 py-14 sm:px-8 lg:py-20"
    >
      <div className="chapter-head grid gap-x-10 gap-y-8 pt-6 lg:grid-cols-12">
        <p className={`eyebrow ${stacked ? 'lg:col-span-12' : 'lg:col-span-3'}`}>
          {index} · {eyebrow}
        </p>
        <div className={stacked ? 'lg:col-span-12' : 'lg:col-span-9'}>{children}</div>
      </div>
    </section>
  );
}

/* ── 03 · Notes pyramid ────────────────────────────────────── */

function NotesPyramid({ product }: { product: Product }) {
  const reduce = useReducedMotion();
  const layers = [
    { label: 'Top', items: product.notes.top },
    { label: 'Heart', items: product.notes.heart },
    { label: 'Base', items: product.notes.base },
  ];
  const column = (layer: (typeof layers)[number], i: number) => (
    <>
      <div
        className="mb-5 flex items-baseline justify-between border-t pt-3"
        style={{ borderColor: `${product.accent}80` }}
      >
        <span className="type-micro text-paper-dim">{layer.label}</span>
        <span className="type-micro text-paper-dim">0{i + 1}</span>
      </div>
      <ul className="flex flex-col gap-3">
        {layer.items.map((item, j) => (
          <li
            key={item}
            className="flex items-center gap-3 text-[clamp(1rem,1.2vw,1.125rem)] leading-snug text-paper"
          >
            {/* each note blooms as a pigment drop in the scent's accent when
                its column scrolls into view */}
            <motion.span
              aria-hidden="true"
              className="size-[6px] shrink-0 rounded-full"
              style={{
                background: product.accent,
                boxShadow: `0 0 9px ${product.accent}99`,
              }}
              initial={reduce ? false : { scale: 0, opacity: 0 }}
              whileInView={{ scale: 1, opacity: 1 }}
              viewport={{ once: true, amount: 0.7 }}
              transition={{ duration: 0.55, delay: j * 0.07, ease: [0.22, 1, 0.36, 1] }}
            />
            {item}
          </li>
        ))}
      </ul>
    </>
  );
  return (
    <Chapter index="03" eyebrow="Structure" label="Notes pyramid">
      <h2 className="type-heading mb-9">The pyramid</h2>
      <div className="grid gap-x-8 gap-y-10 sm:grid-cols-3">
        {layers.map((layer, i) =>
          reduce ? (
            <div key={layer.label} data-row={i}>
              {column(layer, i)}
            </div>
          ) : (
            <motion.div
              key={layer.label}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.6, delay: i * STAGGER, ease: [0.22, 1, 0.36, 1] }}
              data-row={i}
            >
              {column(layer, i)}
            </motion.div>
          )
        )}
      </div>
    </Chapter>
  );
}

/* ── 01 · The substance ─────────────────────────────────────── */

function TheSubstance({ product }: { product: Product }) {
  return (
    <Chapter index="01" eyebrow="The substance" label="The substance">
      <p
        data-cursor="read"
        className="max-w-[46ch] font-display text-[clamp(1.4rem,2.3vw,2rem)] leading-[1.32] text-paper/90"
      >
        {product.description}
      </p>
    </Chapter>
  );
}

/* ── 04 · Editorial pull ────────────────────────────────────── */

function EditorialPull({ product }: { product: Product }) {
  const reduce = useReducedMotion();
  return (
    <Chapter index="04" eyebrow="From the house" label="Editorial">
      <motion.blockquote
        initial={reduce ? false : { opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.5 }}
        transition={{ duration: reduce ? 0 : 0.8, ease: [0.22, 1, 0.36, 1] }}
        className="max-w-[18ch] font-display text-[clamp(2.1rem,4.8vw,4.25rem)] italic leading-[1.04] text-paper"
      >
        {product.editorial}
      </motion.blockquote>
      <p className="type-micro mt-7 text-paper-dim">
        {product.name} · {product.family}
      </p>
    </Chapter>
  );
}

/* ── 3 · Drag-to-tilt bottle ────────────────────────────────── */

const LABEL_STYLE = {
  amber: { bg: '#0E0D0C', fg: '#F4F0EA' },
  still: { bg: '#0E0D0C', fg: '#F4F0EA' },
  undertow: { bg: '#F4F0EA', fg: '#0E0D0C' },
} as const;

const FLACON_CSS = `
.flacon-root[data-anim="1"] .flacon-cue {
  transition: transform 700ms cubic-bezier(0.22, 1, 0.36, 1),
    opacity 700ms cubic-bezier(0.22, 1, 0.36, 1);
}
.flacon-root > * { pointer-events: none; }

.flacon-shadow {
  position: absolute; z-index: -1;
  bottom: -8px; left: 10%; right: 10%; height: 16px;
  background: radial-gradient(ellipse at center, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0) 70%);
  filter: blur(6px);
  transform: translateX(calc(var(--tilt, 0) * 0.5px));
}
.flacon-body {
  position: absolute; inset: 0; z-index: 0;
  background: transparent; overflow: hidden;
  box-shadow: inset 0 0 0 1px rgba(244,240,234,0.10), inset 0 0 24px rgba(0,0,0,0.30);
}
.flacon-empty {
  position: absolute; inset: 0 0 auto 0; height: 18%;
  background: linear-gradient(180deg,
    color-mix(in srgb, var(--accent) 6%, transparent) 0%,
    color-mix(in srgb, var(--accent) 12%, transparent) 100%);
}
.flacon-liquid-wrap { position: absolute; inset: 18% 0 0 0; z-index: 2; }
.flacon-liquid {
  position: absolute; inset: 0;
  background: linear-gradient(180deg,
    color-mix(in srgb, var(--accent) 42%, transparent) 0%,
    color-mix(in srgb, var(--accent) 78%, transparent) 55%,
    color-mix(in srgb, var(--accent) 90%, transparent) 100%);
}
.flacon-meniscus {
  position: absolute; z-index: 3; inset: 0 0 auto 0; height: 2px;
  background: color-mix(in srgb, var(--accent) 60%, white 40%);
  filter: blur(0.5px);
  box-shadow: 0 0 4px color-mix(in srgb, var(--accent) 40%, transparent);
}
.flacon-label {
  position: absolute; z-index: 4; top: 59%; left: 50%;
  transform: translate(-50%, -50%);
  display: flex; flex-direction: column; align-items: center; gap: 6px;
  padding: 8px 12px;
  border: 1px solid color-mix(in srgb, var(--accent) 20%, transparent);
  box-shadow: 0 8px 20px -10px rgba(0,0,0,0.55);
}
.flacon-mark { width: 24px; height: 1px; background: var(--accent); }
.flacon-highlight-key {
  position: absolute; z-index: 5; top: 8%; left: 6%;
  width: 10%; height: 60%;
  background: linear-gradient(180deg,
    rgba(255,255,255,0.35) 0%, rgba(255,255,255,0.10) 40%, rgba(255,255,255,0) 100%);
  border-radius: 50%; filter: blur(2px);
  transform: translateX(calc(var(--tilt, 0) * -0.4px));
}
.flacon-highlight-fill {
  position: absolute; z-index: 5; top: 10%; right: 4%;
  width: 18%; height: 80%;
  background: linear-gradient(180deg,
    rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.02) 100%);
  border-radius: 50%;
  transform: translateX(calc(var(--tilt, 0) * -0.2px));
}
.flacon-side {
  position: absolute; z-index: 6; top: 0; right: 0;
  width: 4px; height: 100%;
  background: linear-gradient(180deg, rgba(0,0,0,0.15) 0%, rgba(0,0,0,0.35) 100%);
  opacity: calc(abs(var(--tilt, 0)) / 12);
}
.flacon-neck {
  position: absolute; z-index: 7; top: -27px; left: 50%;
  width: 30px; height: 30px; transform: translateX(-50%);
  border-radius: 4px 4px 0 0;
  background: linear-gradient(180deg,
    color-mix(in srgb, var(--accent) 8%, transparent),
    color-mix(in srgb, var(--accent) 16%, transparent));
}
.flacon-collar {
  position: absolute; z-index: 8; top: -6px; left: 50%;
  width: 40px; height: 10px; transform: translateX(-50%);
  border-radius: 2px;
  background: color-mix(in srgb, var(--accent) 30%, #1a1a1a);
}
.flacon-cap {
  position: absolute; z-index: 9; left: 50%; transform: translateX(-50%);
  border-radius: 4px;
  background: #1a1a1a;
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.06), inset 0 -1px 0 rgba(0,0,0,0.4),
    0 2px 8px rgba(0,0,0,0.4);
}
.flacon-grain {
  position: absolute; inset: 0; z-index: 10; opacity: 0.04;
  mix-blend-mode: overlay; pointer-events: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E");
}
`;

function TiltBottle({ product }: { product: Product }) {
  const drag = useRef<{ id: number; x: number } | null>(null);
  const vesselHandle = useRef<VesselHandle | null>(null);

  // CSS-flacon tilt — only ever paints the fallback (hidden while the 3D
  // slot is live), so the no-WebGL path keeps its drag behaviour.
  const parts = (el: HTMLDivElement) => ({
    bottle: el,
    band: el.querySelector<HTMLElement>('[data-band]'),
  });

  const setTransform = (el: HTMLDivElement, deg: number, animate: boolean) => {
    const { bottle, band } = parts(el);
    if (!bottle || !band) return;
    const ease = 'transform 700ms cubic-bezier(0.22, 1, 0.36, 1)';
    bottle.style.transition = animate ? ease : 'none';
    band.style.transition = animate ? ease : 'none';
    bottle.style.transform = `rotate(${deg}deg)`;
    band.style.transform = `skewX(${(-deg * 0.9).toFixed(2)}deg)`;
    el.style.setProperty('--tilt', String(deg));
    if (animate) el.dataset.anim = '1';
    else delete el.dataset.anim;
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    drag.current = { id: e.pointerId, x: e.clientX };
    e.currentTarget.setPointerCapture(e.pointerId);
    setTransform(e.currentTarget, 0, false);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drag.current || drag.current.id !== e.pointerId) return;
    const deg = Math.max(-15, Math.min(15, (e.clientX - drag.current.x) * 0.12));
    setTransform(e.currentTarget, deg, false);
  };

  const onPointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!drag.current || drag.current.id !== e.pointerId) return;
    drag.current = null;
    setTransform(e.currentTarget, 0, !prefersReducedMotion());
  };

  const squat = product.slug === 'amber';
  const label = LABEL_STYLE[product.slug];

  return (
    <Chapter id="vessel" index="05" eyebrow="The vessel" label="The vessel" stacked>
      {/* The slot is a normal DOM box (cursor + pointer events intact); the
          stage draws the bottle into it. The CSS flacon below is the no-WebGL
          fallback and hides once the slot goes live. */}
      <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-16">
        <div>
        <div className="relative mx-auto h-[min(64vh,540px)] w-full max-w-[560px]">
          <style>{FLACON_CSS}</style>
          <Vessel
            ref={vesselHandle}
            onPointerDown={() => {
              // iOS needs the DeviceOrientation permission inside a gesture.
              void requestTiltSlosh(() => [vesselHandle.current]);
            }}
            options={{
              slug: product.slug,
              variant: 'product',
              concentration: product.concentration,
              accent: product.accent,
              interactive: true,
            }}
            data-bottle
            data-cursor="drag"
            role="img"
            aria-label={`${product.name} flacon — drag to turn and tip, arrow keys work too`}
            className="absolute inset-0 touch-none select-none outline-none"
            style={{ '--accent': product.accent } as React.CSSProperties}
          >
            {/* Fallback lives INSIDE the slot so [data-vessel-live] can hide
                it — a sibling would sit above the slot and swallow its
                pointer events. */}
            <div className="vessel-fallback absolute inset-0 flex items-center justify-center">
            {/* CSS-flacon drag: only reachable while the fallback is live
                (once the slot goes live, globals.css sets pointer-events:
                none on .vessel-fallback and the 3D drag takes over). */}
            <div
              data-fallback-flacon
              className="flacon-root relative h-[280px] w-[150px] shrink-0 touch-none select-none"
              style={
                {
                  transformOrigin: '50% 100%',
                  '--accent': product.accent,
                } as React.CSSProperties
              }
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerEnd}
              onPointerCancel={onPointerEnd}
            >
              <span aria-hidden="true" className="flacon-shadow flacon-cue" />
              <span
                aria-hidden="true"
                className="flacon-body"
                style={{ borderRadius: squat ? '14px 14px 4px 4px' : '12px 12px 4px 4px' }}
              >
                <span aria-hidden="true" className="flacon-empty" />
                <span data-band aria-hidden="true" className="flacon-liquid-wrap">
                  <span aria-hidden="true" className="flacon-liquid" />
                  <span aria-hidden="true" className="flacon-meniscus" />
                </span>
                <span
                  aria-hidden="true"
                  className="flacon-label"
                  style={{ background: label.bg, color: label.fg }}
                >
                  <span aria-hidden="true" className="flacon-mark" />
                  <span className="font-mono text-[0.6rem] uppercase tracking-[0.18em]">
                    {product.concentration}
                  </span>
                </span>
                <span aria-hidden="true" className="flacon-highlight-key flacon-cue" />
                <span aria-hidden="true" className="flacon-highlight-fill flacon-cue" />
                <span aria-hidden="true" className="flacon-side flacon-cue" />
              </span>
              <span aria-hidden="true" className="flacon-neck" />
              <span aria-hidden="true" className="flacon-collar" />
              <span
                aria-hidden="true"
                className="flacon-cap"
                style={{ width: squat ? 50 : 44, height: squat ? 56 : 48, bottom: 280 + 27 }}
              />
              <span aria-hidden="true" className="flacon-grain" />
            </div>
            </div>
          </Vessel>
        </div>

          <p className="type-micro mt-4 text-center leading-[1.7] text-paper-dim">
            Drag the flacon — it moves like it is full
          </p>
        </div>

        <aside className="flex flex-col gap-9">
          <div>
            <h2 className="type-heading mb-5">{product.name}, in hand</h2>
            <dl className="type-data grid grid-cols-[6rem_1fr] gap-y-3 border-t border-paper/15 pt-5">
              <dt className="uppercase tracking-[0.18em] text-paper-dim">Volume</dt>
              <dd className="text-paper">{product.volume}</dd>
              <dt className="uppercase tracking-[0.18em] text-paper-dim">Family</dt>
              <dd className="text-paper">{product.family}</dd>
              <dt className="uppercase tracking-[0.18em] text-paper-dim">Dress</dt>
              <dd className="text-paper">{product.accent}</dd>
            </dl>
          </div>
          <SizeBuy product={product} />
        </aside>
      </div>
    </Chapter>
  );
}


/**
 * Phase-4.6: a drop of the scent flies from the button, arcs up and lands in
 * the tiny vessel in the header (VesselCount), which fills by one notch.
 * Local DOM + CustomEvent only — no provider, no cart.
 */
function spawnDrop(from: HTMLElement, color: string) {
  const target = document.querySelector<HTMLElement>('[data-nav-vessel]');
  if (!target) return;
  const a = from.getBoundingClientRect();
  const b = target.getBoundingClientRect();
  const x0 = a.left + a.width / 2;
  const y0 = a.top + a.height / 2;
  const x1 = b.left + b.width / 2;
  const y1 = b.top + b.height / 2;

  const drop = document.createElement('div');
  drop.setAttribute('aria-hidden', 'true');
  drop.style.cssText = `position:fixed;left:0;top:0;width:14px;height:14px;border-radius:50%;background:${color};box-shadow:0 0 14px ${color}88;z-index:9998;pointer-events:none;will-change:transform;`;
  document.body.appendChild(drop);

  // Quadratic arc: control point above the midpoint so the drop launches
  // upward before falling into the header vessel.
  const ctrl = { x: (x0 + x1) / 2, y: Math.min(y0, y1) - 140 };
  const state = { p: 0 };
  gsap.to(state, {
    p: 1,
    duration: 0.7,
    ease: 'power2.in',
    onUpdate: () => {
      const t = state.p;
      const mt = 1 - t;
      const x = mt * mt * x0 + 2 * mt * t * ctrl.x + t * t * x1;
      const y = mt * mt * y0 + 2 * mt * t * ctrl.y + t * t * y1;
      const stretch = 1 + 0.45 * Math.sin(t * Math.PI);
      drop.style.transform = `translate3d(${x - 7}px, ${y - 7}px, 0) scale(${(1 / stretch).toFixed(3)}, ${stretch.toFixed(3)})`;
    },
    onComplete: () => {
      drop.remove();
      window.dispatchEvent(new CustomEvent('vessel:add', { detail: { color } }));
    },
  });
}

/* ── 06 · Size + buy block (lives beside the bottle) ────────── */

function SizeBuy({ product }: { product: Product }) {
  const [idx, setIdx] = useState(0);
  const [confirmed, setConfirmed] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const magnetRef = useMagnetic<HTMLSpanElement>(80);
  const size = product.sizes[idx];
  const single = product.sizes.length === 1;

  const onConfirm = (e: React.MouseEvent<HTMLButtonElement>) => {
    setConfirmed(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setConfirmed(false), 2000);
    if (prefersReducedMotion()) {
      window.dispatchEvent(
        new CustomEvent('vessel:add', { detail: { color: product.accent } })
      );
    } else {
      spawnDrop(e.currentTarget, product.accent);
    }
  };

  return (
    <div role="group" aria-label="Size and purchase" className="border-t border-paper/15 pt-6">
      <p className="eyebrow mb-3">06 · Format</p>
      <h3 className="type-heading mb-6">Poured in one size</h3>

      <div
        role="radiogroup"
        aria-label="Size"
        className="relative flex rounded-md border border-paper/20 p-1"
      >
        <span
          aria-hidden="true"
          className={`absolute bottom-1 top-1 rounded-[5px] bg-paper text-ink ${
            single ? 'left-1 w-[calc(100%-8px)]' : 'left-1 w-[calc(50%-4px)]'
          }`}
          style={{
            transform: `translateX(${idx * 100}%)`,
            transition: 'transform 300ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        />
        {product.sizes.map((s, i) => (
          <button
            key={s.volume}
            type="button"
            role="radio"
            aria-checked={i === idx}
            onClick={() => setIdx(i)}
            className={`type-data relative z-10 flex-1 px-3 py-2.5 transition-colors duration-150 ${
              i === idx ? 'text-ink' : 'text-paper-dim hover:text-paper'
            }`}
          >
            {s.volume}
          </button>
        ))}
      </div>

      <p className="mt-6 flex items-baseline gap-3 font-mono tabular-nums text-paper">
        <span className="text-[1.75rem] leading-none">
          <span aria-hidden="true">$</span>
          {size.price}
        </span>
        <span className="type-micro text-paper-dim">/ {size.volume}</span>
      </p>

      <span ref={magnetRef} className="mt-6 block">
        <RippleLink
          as="button"
          type="button"
          onClick={onConfirm}
          data-cursor="pour"
          rippleColor={product.accent}
          className="pointer-events-auto eyebrow block w-full rounded-sm px-8 py-4 text-center transition-opacity duration-150 hover:opacity-90"
          style={{ background: 'var(--color-paper)', color: 'var(--color-ink)' }}
        >
          <span aria-live="polite">{confirmed ? 'In the vessel.' : 'Add to vessel'}</span>
        </RippleLink>
      </span>
    </div>
  );
}

/* ── 07 · Pairings ──────────────────────────────────────────── */

function Pairings({ product, others }: { product: Product; others: Product[] }) {
  const router = useRouter();
  return (
    <Chapter index="07" eyebrow="Best with" label="Pairings">
      <h2 className="type-heading mb-8">Worn beside {product.name}</h2>
      <div className="grid gap-4 sm:grid-cols-2">
        {others.map((other) => (
          <a
            key={other.slug}
            href={`/collection/${other.slug}`}
            data-cursor="pour"
            data-cursor-label="Pour"
            className="group flex items-baseline justify-between gap-6 rounded-md border border-paper/15 px-6 py-5 transition-colors duration-150 hover:border-paper/45"
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
              e.preventDefault();
              void pourTransition({
                origin: e.currentTarget,
                color: other.accent,
                navigate: () => router.push(`/collection/${other.slug}`),
              });
            }}
          >
            <span className="flex flex-col gap-2">
              <span className="type-heading text-paper">{other.name}</span>
              <span className="type-micro text-paper-dim">{other.family}</span>
            </span>
            <span className="type-data shrink-0 text-paper-dim transition-colors group-hover:text-paper">
              ${other.sizes[0].price}
            </span>
          </a>
        ))}
      </div>
    </Chapter>
  );
}

/* ── 02 · Atelier line ──────────────────────────────────────── */

function AtelierLine({ product }: { product: Product }) {
  return (
    <Chapter index="02" eyebrow="Atelier" label="Atelier">
      <figure className="max-w-[40ch] border-l-2 pl-6" style={{ borderColor: product.accent }}>
        <p
          data-cursor="read"
          className="font-display text-[clamp(1.25rem,1.9vw,1.6rem)] italic leading-[1.4] text-paper-dim"
        >
          {product.atelier}
        </p>
        <figcaption className="type-micro mt-5 text-paper-dim">Grasse &amp; Lisbon</figcaption>
      </figure>
    </Chapter>
  );
}

export function ProductDetails({ product, others }: { product: Product; others: Product[] }) {
  return (
    <>
      <TheSubstance product={product} />
      <AtelierLine product={product} />
      <NotesPyramid product={product} />
      <EditorialPull product={product} />
      <TiltBottle product={product} />
      <Pairings product={product} others={others} />
    </>
  );
}
