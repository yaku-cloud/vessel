import type { FluidParams } from './FluidCanvas';

/**
 * One sim signature per scent. Viscosity is the product story:
 * Still is thin and fast, Amber is thick and slow, Undertow never settles.
 */
export const presets = {
  still: {
    color: [0.72, 0.8, 0.86],
    splatForce: 8000,
    velocityDissipation: 0.5, // thin, fast
    densityDissipation: 0.6,
    splatRadius: 0.18,
    curl: 40,
    ambientInterval: 10000,
  },
  amber: {
    color: [0.86, 0.62, 0.28],
    // #13: softened to keep live-input dye below text-contrast threshold
    splatForce: 2400,
    velocityDissipation: 0.15, // viscous, slow
    densityDissipation: 0.32,
    splatRadius: 0.35,
    curl: 15,
    ambientInterval: 4500,
  },
  undertow: {
    color: [0.1, 0.42, 0.46],
    splatForce: 10000,
    velocityDissipation: 0.35,
    densityDissipation: 0.4,
    splatRadius: 0.3,
    curl: 60, // turbulent
    ambientInterval: 4500,
  },
} satisfies Record<string, FluidParams>;

export type ScentKey = keyof typeof presets;

/**
 * Brand-hero sim — oxblood dye #632938 ([0.39, 0.16, 0.22]), deliberately NOT
 * keyed into `presets`: the keys there map 1:1 to product slugs (see
 * ScentKey / lib/products.ts). Physics tuned like the amber preset (thick,
 * slow) per the direction brief: only the identity colour changes.
 *
 * Colour stability (phase 1): dye is additive, so unbounded accumulation
 * climbs the [0.39, 0.16, 0.22] ray until it clips into pink/white
 * (k≈6 → white). densityDissipation 0.32 → 1.25 and splatRadius 0.35 → 0.26
 * cap equilibrium k≈1.5 under heavy stirring: the surface stays wine-dark.
 * Measured worst-case (headless, worst-case fps) after the change: see
 * session report.
 */
export const heroPreset: FluidParams = {
  color: [0.39, 0.16, 0.22],
  splatForce: 2600,
  velocityDissipation: 0.12,
  // Owner (2026-12-12): richer mixing in hero + footer. Dye lingers longer
  // (1.25 → 0.6) and curls more (15 → 30), bursts come more often; the
  // hero's text veils carry legibility. Still well short of the k≈6 white-out.
  densityDissipation: 0.6,
  splatRadius: 0.3,
  curl: 30,
  ambientInterval: 3200,
};

/**
 * Per-scent slosh physics for the 3D vessel (phase 3). Additive — `presets`
 * above is untouched. A damped spring chases the world-level target of the
 * liquid plane inside the bottle:
 *   still    — quick, light, settles almost immediately (stiff + over-damped)
 *   amber    — heavy: soft spring (moves late), medium damping (creeps back)
 *   undertow — under-damped: keeps rocking long after you stop
 * `drive` scales external impulses (pointer stroke, scroll velocity, stir).
 */
export type SloshParams = {
  stiffness: number;
  damping: number;
  drive: number;
};

export const sloshTable: Record<ScentKey, SloshParams> = {
  still: { stiffness: 120, damping: 16, drive: 1.0 },
  amber: { stiffness: 22, damping: 7.5, drive: 0.7 },
  undertow: { stiffness: 55, damping: 2.2, drive: 1.25 },
};
