'use client';

import { useEffect, useImperativeHandle, useRef, type ReactNode, type Ref } from 'react';
import { useReducedMotion } from '@/lib/reduced-motion';
import {
  registerVesselSlot,
  type VesselHandle,
  type VesselSlotOptions,
} from './vessel-registry';

type VesselProps = Omit<React.HTMLAttributes<HTMLDivElement>, 'children'> & {
  options: VesselSlotOptions;
  /** Fallback content (CSS flacon / .vessel box) — stays visible until the
   *  stage marks the slot live, and permanently if WebGL never starts. */
  children?: ReactNode;
  ref?: Ref<VesselHandle>;
};

/**
 * A DOM slot the stage draws a 3D bottle into. The element itself stays an
 * ordinary div (so data-cursor, layout and pointer events keep working);
 * children render as the no-WebGL / pre-hydration fallback.
 *
 * When `options.interactive` is set, drag turns/tips the bottle and arrow
 * keys do the same — both are no-ops under prefers-reduced-motion.
 */
export function Vessel({
  options,
  className,
  style,
  children,
  ref,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  ...rest
}: VesselProps) {  const elRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<VesselHandle | null>(null);
  const dragRef = useRef<{ id: number; x: number; y: number } | null>(null);

  useEffect(() => {
    const el = elRef.current;
    if (!el) return;
    const handle = registerVesselSlot(el, options);
    handleRef.current = handle;
    return () => {
      handle.dispose();
      handleRef.current = null;
    };
    // Re-register only when the slot's identity changes — fill/scale updates
    // go through the handle, not through re-registration.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options.slug, options.variant, options.concentration, options.accent]);

  useImperativeHandle(ref, () => ({
    impulse: (ix, iy) => handleRef.current?.impulse(ix, iy),
    rotate: (dYaw, dPitch) => handleRef.current?.rotate(dYaw, dPitch),
    release: () => handleRef.current?.release(),
    nudge: (yaw, pitch) => handleRef.current?.nudge(yaw, pitch),
    setFill: (t) => handleRef.current?.setFill(t),
    setCapLift: (t) => handleRef.current?.setCapLift(t),
    dispose: () => handleRef.current?.dispose(),
  }));

  // useSyncExternalStore-backed: server and first client render agree, then it
  // updates. A render-time matchMedia read flipped tabIndex between server
  // ("0") and a reduced-motion client (undefined) → hydration mismatch.
  const reduce = useReducedMotion();
  const interactive = options.interactive && !reduce;

  const handleDown = (e: React.PointerEvent<HTMLDivElement>) => {
    onPointerDown?.(e);
    if (!interactive || !handleRef.current) return;
    dragRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    onPointerMove?.(e);
    const d = dragRef.current;
    if (!interactive || !d || d.id !== e.pointerId || !handleRef.current) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    d.x = e.clientX;
    d.y = e.clientY;
    handleRef.current.rotate(dx * 0.011, dy * 0.0045);
  };
  const handleUp = (e: React.PointerEvent<HTMLDivElement>) => {
    onPointerUp?.(e);
    const d = dragRef.current;
    if (!d || d.id !== e.pointerId) return;
    dragRef.current = null;
    handleRef.current?.release();
  };

  const handleKey = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!interactive || !handleRef.current) return;
    const step = 0.16;
    const tilt = 0.055;
    switch (e.key) {
      case 'ArrowLeft':
        handleRef.current.nudge(-step, 0);
        break;
      case 'ArrowRight':
        handleRef.current.nudge(step, 0);
        break;
      case 'ArrowUp':
        handleRef.current.nudge(0, -tilt);
        break;
      case 'ArrowDown':
        handleRef.current.nudge(0, tilt);
        break;
      default:
        return;
    }
    e.preventDefault();
  };

  return (
    <div
      ref={elRef}
      className={className}
      style={style}
      tabIndex={interactive ? 0 : undefined}
      onKeyDown={interactive ? handleKey : undefined}
      onPointerDown={interactive ? handleDown : onPointerDown}
      onPointerMove={interactive ? handleMove : onPointerMove}
      onPointerUp={interactive ? handleUp : onPointerUp}
      onPointerCancel={interactive ? handleUp : undefined}
      {...rest}
    >
      {children}
    </div>
  );
}
