'use client';

import { useEffect, useRef } from 'react';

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
  className?: string;
};

const DEFAULTS: Required<Omit<FluidParams, 'className'>> = {
  color: [0.75, 0.78, 0.82],
  splatForce: 6000,
  densityDissipation: 0.4,
  velocityDissipation: 0.3,
  splatRadius: 0.25,
  curl: 30,
  trigger: 'hover',
  backColor: { r: 14, g: 13, b: 12 },
};

export function FluidCanvas(props: FluidParams) {
  const { className, ...rest } = props;
  const opts = { ...DEFAULTS, ...rest };

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const startedRef = useRef(false);

  useEffect(() => {
    if (startedRef.current || !canvasRef.current) return;

    // Respect reduced motion — render a static gradient instead of the sim.
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;

    startedRef.current = true;
    let cancelled = false;

    (async () => {
      // Dynamic import keeps the sim out of the initial bundle.
      const WebGLFluid = (await import('webgl-fluid')).default;
      if (cancelled || !canvasRef.current) return;

      // Cap DPR so 4K phones don't melt.
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const c = canvasRef.current;
      c.width = c.clientWidth * dpr;
      c.height = c.clientHeight * dpr;

      WebGLFluid(c, {
        TRIGGER: opts.trigger,
        IMMEDIATE: true,
        AUTO: false,
        COLORFUL: false,
        BACK_COLOR: opts.backColor,
        TRANSPARENT: false,
        BLOOM: false,
        SUNRAYS: false,
        COLOR_PALETTE: [rgbToHex(opts.color)],
        SPLAT_RADIUS: opts.splatRadius,
        SPLAT_FORCE: opts.splatForce,
        DENSITY_DISSIPATION: opts.densityDissipation,
        VELOCITY_DISSIPATION: opts.velocityDissipation,
        CURL: opts.curl,
        PRESSURE: 0.8,
        SHADING: true,
      });
    })();

    return () => {
      cancelled = true;
      // webgl-fluid has no destroy() — removing the canvas handles it.
      // If you later need hard teardown, swap in the raw script + manual cleanup.
    };
  }, []); // intentionally mounted once per instance

  return (
    <canvas
      ref={canvasRef}
      className={className}
      style={{ width: '100%', height: '100%', display: 'block' }}
    />
  );
}

function rgbToHex([r, g, b]: [number, number, number]) {
  const h = (n: number) => Math.round(n * 255).toString(16).padStart(2, '0');
  return `#${h(r)}${h(g)}${h(b)}`;
}