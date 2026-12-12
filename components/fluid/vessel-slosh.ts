import { sloshTable } from './fluid-presets';
import type { ScentKey } from './fluid-presets';

/**
 * Damped tilt spring for the liquid plane inside a vessel.
 *
 * The liquid group lives in the bottle's tilt frame; its target rotation is
 * the counter-tilt that keeps the surface world-level (`target = -bottleTilt`).
 * The spring chases that target with per-scent stiffness/damping, so the lag,
 * overshoot and settle time differ per fragrance. External pushes (a pointer
 * stroke across the collection, scroll velocity, nearby stirring) arrive as
 * velocity impulses scaled by the scent's `drive`.
 */
export class SloshSim {
  /** Liquid-plane rotation offset from perfect level, radians (bottle-local). */
  angleX = 0;
  angleZ = 0;
  private velX = 0;
  private velZ = 0;
  private readonly k: number;
  private readonly c: number;
  private readonly drive: number;

  constructor(slug: ScentKey) {
    const p = sloshTable[slug];
    this.k = p.stiffness;
    this.c = p.damping;
    this.drive = p.drive;
  }

  /**
   * Advance one step. `targetX/Z` is the rotation the liquid wants to reach
   * (normally the inverse of the bottle's current tilt).
   */
  update(dt: number, targetX: number, targetZ: number): void {
    const step = Math.min(dt, 1 / 30);
    this.velX += (this.k * (targetX - this.angleX) - this.c * this.velX) * step;
    this.velZ += (this.k * (targetZ - this.angleZ) - this.c * this.velZ) * step;
    this.angleX += this.velX * step;
    this.angleZ += this.velZ * step;
    // Keep the surface physically plausible inside the glass.
    const max = 0.3; // ~17° — pool geometry stays inside the glass
    if (this.angleX > max) { this.angleX = max; this.velX *= -0.2; }
    if (this.angleX < -max) { this.angleX = -max; this.velX *= -0.2; }
    if (this.angleZ > max) { this.angleZ = max; this.velZ *= -0.2; }
    if (this.angleZ < -max) { this.angleZ = -max; this.velZ *= -0.2; }
  }

  /** External push, in rad/s before the scent's drive factor. */
  impulse(ix: number, iy: number): void {
    this.velX += ix * this.drive;
    this.velZ += iy * this.drive;
  }

  /** Rough "is anything still moving" measure for render-when-moving gating. */
  get energy(): number {
    return (
      Math.abs(this.velX) + Math.abs(this.velZ) + Math.abs(this.angleX) + Math.abs(this.angleZ)
    );
  }

  reset(): void {
    this.angleX = 0;
    this.angleZ = 0;
    this.velX = 0;
    this.velZ = 0;
  }
}
