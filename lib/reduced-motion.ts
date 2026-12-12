'use client';

import { useSyncExternalStore } from 'react';

const QUERY = '(prefers-reduced-motion: reduce)';

/** One-shot check, safe to call from an event handler. */
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia(QUERY).matches;
}

/** Reactive version, for components that need to re-render when the OS flips it. */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia(QUERY);
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    },
    () => window.matchMedia(QUERY).matches,
    () => false
  );
}

/**
 * Coarse-only pointers get no custom cursor: there is no hover to follow,
 * and a fake ring on a touchscreen is just a smudge. `any-pointer` keeps the
 * ring on hybrid laptops, where a mouse is one of the available pointers.
 */
export function useFinePointer(): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia('(any-pointer: fine)');
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    },
    () => window.matchMedia('(any-pointer: fine)').matches,
    () => false
  );
}
