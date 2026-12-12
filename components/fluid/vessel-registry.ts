import type { ScentKey } from './fluid-presets';

/**
 * Slot registry — how DOM elements and the WebGL stage find each other
 * WITHOUT a React context (new providers are banned). Slots register on
 * mount; the stage (mounted once per page) reads the map and renders into
 * each slot's bounding rect via scissor viewports.
 *
 * Interaction flows through the returned handle so components never touch
 * three.js themselves:
 *   impulse()  — external slosh push (stroke, scroll velocity, stirring)
 *   rotate()   — direct manipulation (drag / arrow keys)
 *   nudge()    — small animated rotation (key taps)
 */

export type VesselVariant = 'hero' | 'product' | 'collection' | 'atelier';

export type VesselSlotOptions = {
  slug: ScentKey;
  variant: VesselVariant;
  /** Painted onto the bottle's canvas label. */
  concentration: string;
  /** Solid accent — liquid colour + collar tint. */
  accent: string;
  /** Drag/keys turn and tip the bottle. */
  interactive?: boolean;
  /** Extra multiplier on the silhouette (fit tuning per call site). */
  scale?: number;
  /** Fill level 0–1 (atelier scrubs this). */
  fill?: number;
  /** Cap lift0–1 (atelier seal state);0 for every other variant. */
  capLift?: number;
  /** Live fluid canvas to sample as the bottle's environment (hero glass
   *  reflects the dye it sits on). The stage throttles the grab. */
  refractFrom?: () => HTMLCanvasElement | null;
};

export type VesselHandle = {
  /** Slosh push in rad/s-ish units; the scent's drive factor scales it. */
  impulse: (ix: number, iy: number) => void;
  /** Direct rotation from a drag: delta in px. */
  rotate: (dYaw: number, dPitch: number) => void;
  /** Release any drag inertia (pointer up / blur). */
  release: () => void;
  /** Keyboard: yaw/pitch nudge in radians, animated by the stage. */
  nudge: (yaw: number, pitch: number) => void;
  /** Atelier fill scrub. */
  setFill: (t: number) => void;
  /** Atelier seal:0 seated,1 lifted. */
  setCapLift: (t: number) => void;
  dispose: () => void;
};

export type SlotState = {
  el: HTMLElement;
  opts: VesselSlotOptions;
  // interaction state read by the stage each frame
  yaw: number;
  yawVel: number;
  tiltX: number;
  tiltZ: number;
  targetTiltX: number;
  dragging: boolean;
  nudgeYaw: number; // residual keyboard rotation to apply
  nudgePitch: number;
  fill: number;
  capLift: number;
  visible: boolean;
};

const registry = new Map<HTMLElement, SlotState>();
const listeners = new Set<() => void>();

export function onVesselRegistryChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function notify(): void {
  for (const fn of listeners) fn();
}

export function getVesselSlots(): Iterable<SlotState> {
  return registry.values();
}

export function registerVesselSlot(el: HTMLElement, opts: VesselSlotOptions): VesselHandle {
  const state: SlotState = {
    el,
    opts,
    yaw: Math.random() * Math.PI * 2 * 0.08, // slight initial variety, not a spin
    yawVel: 0,
    tiltX: 0,
    tiltZ: 0,
    targetTiltX: 0,
    dragging: false,
    nudgeYaw: 0,
    nudgePitch: 0,
    fill: opts.fill ?? 1,
    capLift: opts.capLift ?? 0,
    visible: false,
  };
  registry.set(el, state);
  notify();

  return {
    impulse: (ix, iy) => {
      // Routed to the stage's per-slot slosh sim (no-op before/after mount).
      stageImpulse?.(state, ix, iy);
    },
    rotate: (dYaw, dPitch) => {
      state.dragging = true;
      state.yaw += dYaw;
      state.yawVel = dYaw * 18; // carried as glide inertia on release
      state.targetTiltX = clamp(state.targetTiltX + dPitch, -0.35, 0.35);
      wake?.();
    },
    release: () => {
      state.dragging = false;
      state.targetTiltX = 0; // eases back upright in the stage loop
      wake?.();
    },
    nudge: (yaw, pitch) => {
      state.nudgeYaw += yaw;
      state.nudgePitch += pitch;
      wake?.();
    },
    setFill: (t) => {
      state.fill = clamp(t, 0, 1);
      wake?.();
    },
    setCapLift: (t) => {
      state.capLift = clamp(t, 0, 1);
      wake?.();
    },
    dispose: () => {
      registry.delete(el);
      notify();
    },
  };
}

// The stage installs these hooks when it mounts (avoids a circular import
// between the registry and the stage component).
let stageImpulse: ((state: SlotState, ix: number, iy: number) => void) | null = null;
let wake: (() => void) | null = null;

export function installVesselStageHooks(
  impulse: (state: SlotState, ix: number, iy: number) => void,
  wakeFn: () => void
): () => void {
  stageImpulse = impulse;
  wake = wakeFn;
  return () => {
    stageImpulse = null;
    wake = null;
  };
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}
