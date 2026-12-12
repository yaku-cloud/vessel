import gsap from 'gsap';

type PourOptions = {
  /** The element being clicked (its rect is the origin of the pour). */
  origin: HTMLElement;
  /** Overlay color while covered — use the product's accent. */
  color: string;
  /** Route change happens here, while the screen is fully covered. */
  navigate: () => void;
  /** Extra beat under cover, so the new page has time to paint (ms). */
  hold?: number;
  /** POUR IN length in seconds. Slower reads premium, faster reads responsive. */
  duration?: number;
  /** POUR IN / DRAIN ease. 'expo.inOut' is snappier, 'sine.inOut' lazier. */
  ease?: string;
  /** DRAIN length in seconds. */
  drainDuration?: number;
  /** Beat before the DRAIN starts (seconds). Raise it for slow devices. */
  drainDelay?: number;
  /** Origin corner radius in px. Defaults to the origin's own border-radius. */
  radius?: number;
};

export const pourDefaults = {
  hold: 120,
  duration: 0.75,
  drainDuration: 0.7,
  ease: 'power3.inOut',
  drainDelay: 0.1,
};

/** Guards against a second click starting a pour while one is running. */
let pouring = false;

type Edges = { top: number; right: number; bottom: number; left: number };

export async function pourTransition({
  origin,
  color,
  navigate,
  hold = pourDefaults.hold,
  duration = pourDefaults.duration,
  ease = pourDefaults.ease,
  drainDuration = pourDefaults.drainDuration,
  drainDelay = pourDefaults.drainDelay,
  radius,
}: PourOptions): Promise<void> {
  if (pouring) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Reduced motion: instant, no overlay.
  if (reduce) {
    navigate();
    return;
  }

  pouring = true;

  // Kept for signature compatibility: the wet edge is analytic now, but the
  // origin's roundness still biases the wave phase at the corners.
  const radiusPx = radius ?? readRadius(origin);

  const layers = buildLayers(color);
  document.body.appendChild(layers.host);

  const r = origin.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  // Inset edges, in px: [top, right, bottom, left].
  const edges: Edges = {
    top: r.top,
    right: vw - r.right,
    bottom: vh - r.bottom,
    left: r.left,
  };
  const spread = { value: 0 };
  // Real-time clock driving the edge undulation — continuous across phases.
  const t0 = performance.now();

  applyWet(layers.sheet, edges, 0, 0, radiusPx);
  applyWet(layers.halo, edges, 0, 0, radiusPx);

  // Lock scroll while we transition.
  const prevOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';

  const setBoth = () => {
    const clock = (performance.now() - t0) / 1000;
    applyWet(layers.sheet, edges, 0, clock, radiusPx);
    applyWet(layers.halo, edges, spread.value, clock, radiusPx);
    // The after-layer always shares the sheet's clip so it morphs inside it.
    if (layers.after) applyWet(layers.after, edges, 0, clock, radiusPx);
  };

  try {
    // ── Phase 1 · POUR IN (card rect → full screen, wet edge) ──
    await new Promise<void>((resolve) => {
      gsap.to(edges, {
        top: 0,
        right: 0,
        bottom: 0,
        left: 0,
        duration,
        ease,
        onUpdate: setBoth,
        onComplete: resolve,
      });
      gsap.to(spread, { value: 40, duration, ease: 'power2.out', overwrite: 'auto' });
      // The fill becomes the first frame of the product hero: crossfade the
      // flat accent into an ink surface with accent blooms (the hero's
      // IMMEDIATE-splat look) while the pour is still expanding, so the
      // reveal under the drain has no colour cut.
      if (layers.after) {
        gsap.to(layers.after, {
          opacity: 1,
          duration: duration * 0.55,
          delay: duration * 0.3,
          ease: 'power2.inOut',
        });
      }
    });

    // ── Phase 2 · NAVIGATE UNDER COVER ──────────────────────
    // Listen before navigating: the new hero's fluid announces its first
    // painted frame; drain only then (capped, so a slow GPU can't stall).
    const fluidReady = new Promise<void>((resolve) => {
        const done = () => {
          window.removeEventListener('vessel:fluid-ready', done);
          resolve();
        };
        window.addEventListener('vessel:fluid-ready', done);
        setTimeout(done, 1200);
    });
    navigate();
    await new Promise<void>((resolve) => setTimeout(resolve, hold));
    await fluidReady;

    // ── Phase 3 · DRAIN OUT (surface lifts off the top edge) ─
    await new Promise<void>((resolve) => {
      gsap.to(edges, {
        bottom: vh,
        duration: drainDuration,
        ease,
        delay: drainDelay,
        onUpdate: setBoth,
        onComplete: resolve,
      });
      gsap.to(spread, { value: 0, duration: drainDuration, ease: 'power2.in', overwrite: 'auto' });
    });
  } finally {
    document.body.style.overflow = prevOverflow;
    layers.host.remove();
    pouring = false;
  }
}

function buildLayers(color: string) {
  const host = document.createElement('div');
  host.setAttribute('aria-hidden', 'true');
  host.style.cssText = 'position:fixed;inset:0;z-index:9999;pointer-events:none;';

  const sheet = document.createElement('div');
  sheet.style.cssText = `
    position:absolute;
    inset:0;
    background:${color};
    box-shadow:
      inset 0 1px 0 rgba(255,255,255,0.18),
      inset 0 120px 160px -80px rgba(255,255,255,0.12),
      inset 0 -140px 180px -80px rgba(0,0,0,0.35);
    will-change:clip-path;
  `;

  // Flat ink, the hero's own ground: the accent fades into it during the
  // pour, so the drain lifts onto the hero with no invented shapes.
  const after = document.createElement('div');
  after.style.cssText = `
    position:absolute;
    inset:0;
    opacity:0;
    background:#0e0d0c;
    will-change:clip-path, opacity;
  `;

  // Blurred twin, a few px wider: reads as wetness spreading ahead of the front.
  const halo = document.createElement('div');
  halo.style.cssText = `
    position:absolute;
    inset:0;
    background:${color};
    filter:blur(20px);
    opacity:0.5;
    will-change:clip-path;
  `;

  host.append(halo, sheet, after);
  return { host, sheet, halo, after };
}

/**
 * Wet, uneven animated edge (phase-4.5): the covering rect is clip-pathed as
 * a polygon whose four borders carry two superimposed sine waves, undulating
 * in real time. Wave amplitude on an edge fades as that edge reaches the
 * viewport border (inset < 60px), so full coverage is perfectly sealed —
 * no page shows through notches while the route swaps underneath.
 */
function applyWet(
  el: HTMLElement,
  e: Edges,
  spread: number,
  clock: number,
  radiusPx: number
) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  // Outward push for the halo twin.
  const top = e.top - spread;
  const right = e.right - spread;
  const bottom = e.bottom - spread;
  const left = e.left - spread;
  // Per-edge activity: full wave while the edge travels, flat when sealed.
  const amp = (inset: number) => Math.max(0, Math.min(1, (inset - 4) / 60)) * 15;

  const wave = (edge: number, u: number) =>
    Math.sin(u * 4.7 + clock * 7.1 + edge * 1.7) * 0.64 +
    Math.sin(u * 9.1 - clock * 5.3 + edge * 3.1) * 0.36;

  const pts: string[] = [];
  const K = 7;
  const wTop = amp(e.top);
  const wRight = amp(e.right);
  const wBottom = amp(e.bottom);
  const wLeft = amp(e.left);

  // Top edge: left → right
  for (let i = 0; i <= K; i++) {
    const u = i / K;
    const x = left + (vw - right - left) * u;
    pts.push(`${x.toFixed(1)}px ${(top + wave(0, u) * wTop).toFixed(1)}px`);
  }
  // Right edge: top → bottom
  for (let i = 1; i <= K; i++) {
    const u = i / K;
    const y = top + (vh - bottom - top) * u;
    pts.push(`${(vw - right + wave(1, u) * wRight).toFixed(1)}px ${y.toFixed(1)}px`);
  }
  // Bottom edge: right → left
  for (let i = 1; i <= K; i++) {
    const u = i / K;
    const x = vw - right - (vw - right - left) * u;
    pts.push(`${x.toFixed(1)}px ${(vh - bottom + wave(2, u) * wBottom).toFixed(1)}px`);
  }
  // Left edge: bottom → top
  for (let i = 1; i < K; i++) {
    const u = i / K;
    const y = vh - bottom - (vh - bottom - top) * u;
    pts.push(`${(left + wave(3, u) * wLeft).toFixed(1)}px ${y.toFixed(1)}px`);
  }

  // `radiusPx` stays in the signature (pour options compatibility) but the
  // polygon edge supersedes corner rounding — the wet wave IS the edge now.
  void radiusPx;
  el.style.clipPath = `polygon(${pts.join(',')})`;
}

function readRadius(el: HTMLElement) {
  const value = getComputedStyle(el).borderTopLeftRadius;
  const px = Number.parseFloat(value);
  return Number.isFinite(px) ? px : 0;
}
