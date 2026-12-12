import gsap from 'gsap';

type PourOptions = {
  /** The element being clicked (its rect is the origin of the pour). */
  origin: HTMLElement;
  /** Overlay color while covered — use the product's accent. */
  color: string;
  /** Route change happens here, while the screen is fully covered. */
  navigate: () => void;
  /** Optional: extra beat before reveal. */
  hold?: number;
};

export async function pourTransition({
  origin,
  color,
  navigate,
  hold = 120,
}: PourOptions): Promise<void> {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Reduced motion: instant, no overlay.
  if (reduce) {
    navigate();
    return;
  }

  const overlay = document.createElement('div');
  overlay.setAttribute('aria-hidden', 'true');
  overlay.style.cssText = `
    position: fixed;
    inset: 0;
    background: ${color};
    z-index: 9999;
    pointer-events: none;
    will-change: clip-path;
  `;
  document.body.appendChild(overlay);

  const r = origin.getBoundingClientRect();
  const startClip = `inset(${r.top}px ${window.innerWidth - r.right}px ${
    window.innerHeight - r.bottom
  }px ${r.left}px round 12px)`;

  overlay.style.clipPath = startClip;

  // Lock scroll while we transition.
  const prevOverflow = document.body.style.overflow;
  document.body.style.overflow = 'hidden';

  try {
    // ── Phase 1 · POUR IN (card rect → full screen) ──────────
    await new Promise<void>((resolve) => {
      gsap.to(overlay, {
        clipPath: 'inset(0px 0px 0px 0px round 0px)',
        duration: 0.75,
        ease: 'power3.inOut',
        onComplete: resolve,
      });
    });

    // ── Phase 2 · NAVIGATE UNDER COVER ──────────────────────
    navigate();
    await new Promise<void>((resolve) => setTimeout(resolve, hold));

    // ── Phase 3 · DRAIN OUT (full screen → wipe upward) ─────
    await new Promise<void>((resolve) => {
      gsap.to(overlay, {
        clipPath: 'inset(0px 0px 100% 0px round 0px)',
        duration: 0.7,
        ease: 'power3.inOut',
        delay: 0.1,
        onComplete: resolve,
      });
    });
  } finally {
    document.body.style.overflow = prevOverflow;
    overlay.remove();
  }
}