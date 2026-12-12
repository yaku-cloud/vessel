'use client';

import type { VesselHandle } from './vessel-registry';

/**
 * Tilt-to-slosh on phones. iOS requires the DeviceOrientation permission to
 * be requested inside a user gesture, so callers invoke this from a tap
 * handler; other platforms attach immediately. Touch gestures remain the
 * fallback (collection swipe/scroll velocity, product drag) — this only adds
 * a second input once granted.
 */

type OrientationState = { gamma: number; beta: number } | null;

let attached = false;
let handles: (() => (VesselHandle | null)[]) = () => [];
let last: OrientationState = null;
let lastT = 0;

function onOrientation(e: DeviceOrientationEvent) {
  if (e.gamma == null || e.beta == null) return;
  const now = performance.now();
  const dt = Math.max(16, now - lastT);
  const prev = last;
  last = { gamma: e.gamma, beta: e.beta };
  lastT = now;
  if (!prev) return;
  // Degrees per ms → impulse units (rad/s-ish), clamped to gentle pushes.
  const dg = (e.gamma - prev.gamma) / dt;
  const db = (e.beta - prev.beta) / dt;
  const ix = Math.max(-0.9, Math.min(0.9, db * 1.4));
  const iy = Math.max(-0.9, Math.min(0.9, dg * 1.4));
  if (Math.abs(ix) + Math.abs(iy) < 0.02) return;
  for (const h of handles()) h?.impulse(ix, iy);
}

export async function requestTiltSlosh(
  getHandles: () => (VesselHandle | null)[]
): Promise<boolean> {
  if (!window.matchMedia('(pointer: coarse)').matches) return false;
  handles = getHandles;
  if (attached) return true;

  try {
    const DOE = window.DeviceOrientationEvent as unknown as
      | { requestPermission?: () => Promise<string> }
      | undefined;
    if (DOE && typeof DOE.requestPermission === 'function') {
      const res = await DOE.requestPermission();
      if (res !== 'granted') return false;
    }
  } catch {
    return false; // permission denied or unsupported
  }

  if (typeof window.DeviceOrientationEvent === 'undefined') return false;
  window.addEventListener('deviceorientation', onOrientation, { passive: true });
  attached = true;
  last = null;
  return true;
}
