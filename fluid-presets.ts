import type { FluidParams } from './FluidCanvas';

export const presets = {
  still: {
    color: [0.72, 0.80, 0.86],
    splatForce: 8000,
    velocityDissipation: 0.5,   // thin, fast
    densityDissipation: 0.6,
    splatRadius: 0.18,
    curl: 40,
  },
  amber: {
    color: [0.86, 0.62, 0.28],
    splatForce: 3500,
    velocityDissipation: 0.15,  // viscous, slow
    densityDissipation: 0.2,
    splatRadius: 0.35,
    curl: 15,
  },
  undertow: {
    color: [0.10, 0.42, 0.46],
    splatForce: 10000,
    velocityDissipation: 0.35,
    densityDissipation: 0.4,
    splatRadius: 0.3,
    curl: 60,                   // turbulent
  },
} satisfies Record<string, FluidParams>;