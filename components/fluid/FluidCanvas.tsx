'use client';

import { useEffect, useImperativeHandle, useRef } from 'react';

export type FluidParams = {
  /** 0–1 RGB triplet used to tint splats */
  color?: [number, number, number];
  /** How hard cursor movement stirs the fluid */
  splatForce?: number;
  /** How quickly color fades (higher = faster) */
  densityDissipation?: number;
  /** How quickly motion settles (higher = faster) */
  velocityDissipation?: number;
  /** Radius of each splat, 0.01–1 */
  splatRadius?: number;
  /** Swirl intensity */
  curl?: number;
  /** Trigger on hover (default) or click */
  trigger?: 'hover' | 'click';
  /** Background color of the canvas, 0–255 rgb */
  backColor?: { r: number; g: number; b: number };
  /** Paint random splats on mount so the surface is never dead on arrival */
  immediate?: boolean;
  /** Periodically seed fresh splats so the surface never goes flat at rest. */
  ambient?: boolean;
  /** Interval between ambient bursts, ms. */
  ambientInterval?: number;
  className?: string;
};

export type FluidCanvasHandle = {
  /** Seed 3–4 splats at random positions along the canvas edges. */
  reseed: () => void;
};

// DOM attributes (data-*, aria-*, id...) pass through to the <canvas>.
// FluidParams keys are excluded from the DOM type to avoid the legacy
// `color?: string` collision with FluidParams.color.
type FluidCanvasProps = FluidParams &
  Omit<React.CanvasHTMLAttributes<HTMLCanvasElement>, keyof FluidParams>;

const FLUID_KEYS = new Set<string>([
  'color',
  'splatForce',
  'densityDissipation',
  'velocityDissipation',
  'splatRadius',
  'curl',
  'trigger',
  'backColor',
  'immediate',
  'ambient',
  'ambientInterval',
]);

const DEFAULTS: Required<Omit<FluidParams, 'className'>> = {
  color: [0.75, 0.78, 0.82],
  splatForce: 6000,
  densityDissipation: 0.4,
  velocityDissipation: 0.3,
  splatRadius: 0.25,
  curl: 30,
  trigger: 'hover',
  backColor: { r: 14, g: 13, b: 12 },
  immediate: true,
  ambient: false,
  ambientInterval: 12000,
};

export function FluidCanvas({
  ref,
  ...props
}: FluidCanvasProps & { ref?: React.Ref<FluidCanvasHandle> }) {
  const { className, ...rest } = props;

  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Resolve the config once and keep it for the life of the instance — the sim
  // can't be retinted in place. Pass a `key` at the call site to change colour.
  const optsRef = useRef<Required<Omit<FluidParams, 'className'>> | null>(null);
  if (optsRef.current == null) {
    const fluid: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(rest)) {
      if (FLUID_KEYS.has(k)) fluid[k] = v;
    }
    optsRef.current = { ...DEFAULTS, ...fluid };
  }

  const domProps = Object.fromEntries(Object.entries(rest).filter(([k]) => !FLUID_KEYS.has(k)));

  // webgl-fluid exposes no splat API; the only public door is the `mousemove`
  // listener it binds to the canvas after init. A synthetic event with
  // overridden offsetX/offsetY therefore seeds a splat at an exact point —
  // here, four points along random edges.
  const fireSplatAt = (canvas: HTMLCanvasElement, x: number, y: number, dx: number, dy: number) => {
    for (const [px, py] of [
      [x, y],
      [x + dx, y + dy],
    ]) {
      const ev = new MouseEvent('mousemove', { bubbles: true });
      Object.defineProperty(ev, 'offsetX', { value: Math.max(2, Math.min(canvas.clientWidth - 2, px)) });
      Object.defineProperty(ev, 'offsetY', { value: Math.max(2, Math.min(canvas.clientHeight - 2, py)) });
      canvas.dispatchEvent(ev);
    }
  };

  useImperativeHandle(
    ref,
    () => ({
      reseed: () => {
        const c = canvasRef.current;
        if (!c) return;
        const w = c.clientWidth;
        const h = c.clientHeight;
        if (!w || !h) return;
        try {
          for (let k = 0; k < 4; k++) {
            const edge = Math.floor(Math.random() * 4);
            const along = Math.random();
            const x = edge === 0 ? along * w : edge === 1 ? w - 3 : edge === 2 ? along * w : 3;
            const y = edge === 0 ? 3 : edge === 1 ? along * h : edge === 2 ? h - 3 : along * h;
            fireSplatAt(c, x, y, (Math.random() - 0.5) * 90, (Math.random() - 0.5) * 90);
          }
        } catch {
          // sim never initialised (reduced motion / no WebGL) — no-op
        }
      },
    }),
    []
  );

  useEffect(() => {
    const c = canvasRef.current;
    const opts = optsRef.current!;
    if (!c) return;

    // Fallback paints through CSS: whatever we set here stays hidden behind
    // the WebGL surface once the sim runs, and shows instead of a black hole
    // when we never get to run it (reduced motion, no WebGL, init threw).
    const [r, g, b] = opts.color;
    const tint = `rgb(${Math.round(r * 255)} ${Math.round(g * 255)} ${Math.round(b * 255)})`;
    const { r: br, g: bg, b: bb } = opts.backColor;
    const fallbackBg = `radial-gradient(120% 90% at 20% 90%, color-mix(in oklab, ${tint} 55%, transparent), transparent 65%), rgb(${br} ${bg} ${bb})`;
    // Until the sim paints its first frame the canvas is flat ink: the blobby
    // fallback gradient used to flash through while the route swapped in.
    c.style.background = `rgb(${br} ${bg} ${bb})`;

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {
      c.style.background = fallbackBg;
      return;
    }

    let cancelled = false;
    // Vendored build (./vendor/webgl-fluid.mjs, MIT): exposes pause/resume/
    // destroy so the sim's own rAF loop can stop completely when this canvas
    // is off-screen or the tab is hidden (#7) — the npm package has no such
    // API and would render forever.
    let api: import('./vendor/webgl-fluid.mjs').WebGLFluidHandle | null = null;
    let inView = true;
    let pageHidden = document.hidden;

    const syncPlayback = () => {
      if (!api) return;
      if (inView && !pageHidden) api.resume();
      else api.pause();
    };

    const io = new IntersectionObserver(
      ([entry]) => {
        inView = entry.isIntersecting;
        syncPlayback();
      },
      { threshold: 0 }
    );
    io.observe(c);

    const onVisibility = () => {
      pageHidden = document.hidden;
      syncPlayback();
    };
    document.addEventListener('visibilitychange', onVisibility);

    (async () => {
      // Dynamic import keeps the sim out of the initial bundle.
      const { default: WebGLFluid } = await import('./vendor/webgl-fluid.mjs');
      if (cancelled || !canvasRef.current) return;

      try {
        api = WebGLFluid(canvasRef.current, {
          TRIGGER: opts.trigger,
          IMMEDIATE: opts.immediate,
          AUTO: opts.ambient,
          ...(opts.ambient
            ? { INTERVAL: opts.ambientInterval, SPLAT_COUNT: 4 }
            : {}),
          COLORFUL: false,
          SPLAT_COLOR: { r, g, b },
          SPLAT_RADIUS: opts.splatRadius,
          SPLAT_FORCE: opts.splatForce,
          DENSITY_DISSIPATION: opts.densityDissipation,
          VELOCITY_DISSIPATION: opts.velocityDissipation,
          CURL: opts.curl,
          PRESSURE: 0.8,
          SHADING: true,
          BLOOM: false,
          SUNRAYS: false,
          TRANSPARENT: false,
          BACK_COLOR: opts.backColor,
        });
        syncPlayback(); // in case it scrolled off-screen during import
        // Two frames in, the surface holds real pixels: tell the pour.
        requestAnimationFrame(() =>
          requestAnimationFrame(() => window.dispatchEvent(new Event('vessel:fluid-ready')))
        );
      } catch {
        // No WebGL, or the context pool is exhausted → show the CSS fallback.
        c.style.background = fallbackBg;
        window.dispatchEvent(new Event('vessel:fluid-ready'));
      }
    })();

    return () => {
      cancelled = true;
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      // Stops the rAF loop, clears the AUTO timer, removes listeners.
      // Deliberately NOT calling WEBGL_lose_context: Strict Mode re-runs the
      // effect against the same canvas, and a lost context can never be
      // reclaimed on that element — the remounted surface renders blank.
      api?.destroy();
      api = null;
    };
  }, []); // mounted once per instance; remount with a `key` to retint

  return (
    <canvas
      ref={canvasRef}
      className={className}
      {...domProps}
      style={{ width: '100%', height: '100%', display: 'block' }}
    />
  );
}
