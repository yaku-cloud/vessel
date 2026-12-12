'use client';

import { useEffect, useRef } from 'react';

/**
 * Dot + ring cursor.
 *
 * The dot sits exactly on the pointer (no lag, so aim is never in doubt); the
 * ring trails it with a short exponential follow. Nothing is glossy, nothing
 * stretches, splits or leaves a wake — the pointer's job is to be found and to
 * say what the thing under it will do.
 *
 * State precedence (unchanged from the earlier machine): [data-cursor] value →
 * canvas ('stir') → interactive elements ('link') → 'default'; 'press' is a
 * transient overlay. [data-cursor-label] overrides the caption text.
 *
 *   default  8px dot, 26px ring
 *   link     dot shrinks, ring grows 2.2× and tints
 *   pour     ring contracts, "Pour →"
 *   drag     dot hidden, ring becomes two chevrons, "Drag"
 *   view     ring expands, "View"
 *   read     dot becomes a 4px vertical bar, no ring
 *   stir     ring gone, small dot (over the fluid canvas)
 *   press    whole cursor scales to 0.85
 *
 * Skips on touch / no fine pointer and under reduced motion (the system
 * cursor stays). Mounts once, owns html[data-custom-cursor="on"] and hides the
 * system cursor on EVERY element — links carry their own UA hand cursor, which
 * `html { cursor: none }` alone does not override.
 */

type CursorState = 'default' | 'link' | 'pour' | 'drag' | 'view' | 'read' | 'stir';

const LABELS: Record<CursorState, string | null> = {
  default: null,
  link: null,
  pour: 'Pour →',
  drag: 'Drag',
  view: 'View',
  read: null,
  stir: null,
};

type Look = {
  dotW: number;
  dotH: number;
  dotOpacity: number;
  ring: number;
  ringOpacity: number;
  ringFill: number;
  chevrons: boolean;
};

const BASE_RING = 26;

const LOOK: Record<CursorState, Look> = {
  default: { dotW: 8, dotH: 8, dotOpacity: 1, ring: BASE_RING, ringOpacity: 0.7, ringFill: 0, chevrons: false },
  link: { dotW: 5, dotH: 5, dotOpacity: 1, ring: BASE_RING * 2.2, ringOpacity: 0.95, ringFill: 0.08, chevrons: false },
  pour: { dotW: 6, dotH: 6, dotOpacity: 1, ring: 20, ringOpacity: 1, ringFill: 0, chevrons: false },
  drag: { dotW: 8, dotH: 8, dotOpacity: 0, ring: 48, ringOpacity: 1, ringFill: 0, chevrons: true },
  view: { dotW: 6, dotH: 6, dotOpacity: 1, ring: 66, ringOpacity: 0.95, ringFill: 0.06, chevrons: false },
  read: { dotW: 4, dotH: 22, dotOpacity: 1, ring: BASE_RING, ringOpacity: 0, ringFill: 0, chevrons: false },
  stir: { dotW: 4, dotH: 4, dotOpacity: 1, ring: BASE_RING, ringOpacity: 0, ringFill: 0, chevrons: false },
};

const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const PAPER = '232, 226, 216';
const INK = '14, 13, 12';

export function CustomCursor() {
  const dotRef = useRef<HTMLDivElement>(null);
  const dotInnerRef = useRef<HTMLSpanElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const ringInnerRef = useRef<HTMLSpanElement>(null);
  const chevRef = useRef<SVGSVGElement>(null);
  const labelRef = useRef<HTMLDivElement>(null);
  const labelTextRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (window.matchMedia('(hover: none)').matches) return;
    if (!window.matchMedia('(any-pointer: fine)').matches) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const dot = dotRef.current;
    const dotInner = dotInnerRef.current;
    const ring = ringRef.current;
    const ringInner = ringInnerRef.current;
    const chev = chevRef.current;
    const label = labelRef.current;
    const labelText = labelTextRef.current;
    const html = document.documentElement;
    if (!dot || !dotInner || !ring || !ringInner || !chev || !label || !labelText) return;

    html.dataset.customCursor = 'on';
    html.style.cursor = 'none';

    const mouse = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const ringPos = { ...mouse };
    let state: CursorState = 'default';
    let pressed = false;
    let visible = false;
    let lastT = performance.now();
    let lastHoverEl: Element | null = null;
    let labelOverride: string | null = null;
    let shownLabel: string | null = null;
    let labelTimer: ReturnType<typeof setTimeout> | null = null;
    let appliedKey = '';
    let raf = 0;

    const detect = (el: Element | null): CursorState => {
      if (!el) return 'default';
      const dc = el.closest('[data-cursor]');
      if (dc) {
        const raw = dc.getAttribute('data-cursor');
        if (raw && raw in LOOK) return raw as CursorState;
        return 'link';
      }
      if (el.tagName === 'CANVAS') return 'stir';
      if (el.closest('a, button, [role="button"], input, textarea, select')) return 'link';
      return 'default';
    };

    // Writes the look for the current state/press/visibility, only when
    // something actually changed.
    const apply = () => {
      const look = LOOK[state];
      const key = `${state}|${pressed ? 1 : 0}|${visible ? 1 : 0}`;
      if (key === appliedKey) return;
      appliedKey = key;
      const k = pressed ? 0.85 : 1;
      const vis = visible ? 1 : 0;
      const t = `width 220ms ${EASE}, height 220ms ${EASE}, opacity 180ms ${EASE}, transform 150ms ${EASE}, background-color 200ms ${EASE}, border-radius 220ms ${EASE}`;

      dotInner.style.transition = t;
      dotInner.style.width = `${look.dotW}px`;
      dotInner.style.height = `${look.dotH}px`;
      dotInner.style.borderRadius = look.dotH > look.dotW * 2 ? '2px' : '999px';
      dotInner.style.opacity = String(look.dotOpacity * vis);
      dotInner.style.transform = `translate(-50%, -50%) scale(${k})`;

      ringInner.style.transition = t;
      ringInner.style.width = `${look.ring}px`;
      ringInner.style.height = `${look.ring}px`;
      ringInner.style.opacity = String(look.ringOpacity * vis);
      ringInner.style.transform = `translate(-50%, -50%) scale(${k})`;
      ringInner.style.backgroundColor = `rgba(${PAPER}, ${look.ringFill})`;
      // chevron mode: the ring outline gives way to the two arrows
      ringInner.style.borderColor = look.chevrons ? 'transparent' : `rgba(${PAPER}, 0.9)`;
      ringInner.style.boxShadow = look.chevrons ? 'none' : `0 0 0 1px rgba(${INK}, 0.35)`;
      chev.style.opacity = look.chevrons ? '1' : '0';
    };

    const setLabel = (text: string | null) => {
      const want = visible ? text : null;
      if (want === shownLabel) {
        label.style.opacity = want ? '1' : '0';
        return;
      }
      if (labelTimer) clearTimeout(labelTimer);
      label.style.opacity = '0';
      const hold = shownLabel !== null && want !== null ? 120 : 0;
      labelTimer = setTimeout(() => {
        shownLabel = want;
        labelText.textContent = want ?? '';
        label.style.opacity = want ? '1' : '0';
      }, hold);
    };

    const applyFromEl = (el: Element | null) => {
      const next = detect(el);
      const overrideEl = el?.closest('[data-cursor-label]') ?? null;
      const nextOverride = overrideEl?.getAttribute('data-cursor-label') ?? null;
      lastHoverEl = el;
      if (next === state && nextOverride === labelOverride) return;
      state = next;
      labelOverride = nextOverride;
    };

    const onMove = (e: PointerEvent) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      if (!visible) {
        visible = true;
        ringPos.x = mouse.x; // first sight: no swoop in from the middle of the screen
        ringPos.y = mouse.y;
      }
    };
    const onOver = (e: PointerEvent) => {
      if (e.target instanceof Element) applyFromEl(e.target);
    };
    const onDown = () => {
      pressed = true;
    };
    const onUp = () => {
      pressed = false;
    };
    const onLeave = () => {
      visible = false;
    };
    const onEnter = () => {
      visible = true;
    };

    const tick = (now: number) => {
      const dt = Math.min(64, Math.max(1, now - lastT));
      lastT = now;

      // Dot: exactly on the pointer. Ring: exponential follow, ~70ms time
      // constant (frame-rate independent).
      const follow = 1 - Math.exp(-dt / 70);
      ringPos.x += (mouse.x - ringPos.x) * follow;
      ringPos.y += (mouse.y - ringPos.y) * follow;
      dot.style.transform = `translate3d(${mouse.x}px, ${mouse.y}px, 0)`;
      ring.style.transform = `translate3d(${ringPos.x}px, ${ringPos.y}px, 0)`;

      if (visible && !document.hidden) {
        // Re-resolve hover from position, not just pointerover: covers motion
        // that starts inside a target (the fluid canvas) and content
        // scrolling under a stationary cursor.
        const under = document.elementFromPoint(mouse.x, mouse.y);
        if (under !== lastHoverEl) applyFromEl(under);

        // Caption placement. Default: beside the ring. When an explicit
        // data-cursor-label target is hovered (scent rows, pairing cards) the
        // pill is anchored to that target's TOP EDGE instead — beside the
        // ring it landed on the row's concentration/size/price data. Targets
        // too close to the viewport top (nav links) keep the default.
        const labelTarget =
          labelOverride !== null
            ? (lastHoverEl?.closest?.('[data-cursor-label]') ?? lastHoverEl)
            : null;
        const lr = labelTarget?.getBoundingClientRect();
        if (lr && lr.top > 56) {
          const lx = Math.min(Math.max(ringPos.x, lr.left + 46), lr.right - 46);
          label.style.transform = `translate3d(${lx}px, ${lr.top - 6}px, 0) translate(-50%, -100%)`;
        } else {
          // Below the ring, centred — beside it the pill sat on top of the
          // neighbouring nav word / the link's own text. Flips above when
          // there is no room under the cursor.
          const gap = LOOK[state].ring / 2 + 10;
          const below = ringPos.y < window.innerHeight - 64;
          label.style.transform = below
            ? `translate3d(${ringPos.x}px, ${ringPos.y + gap}px, 0) translateX(-50%)`
            : `translate3d(${ringPos.x}px, ${ringPos.y - gap}px, 0) translate(-50%, -100%)`;
        }
        apply();
        setLabel(labelOverride ?? LABELS[state]);
      } else {
        apply();
        setLabel(null);
      }

      raf = requestAnimationFrame(tick);
    };

    html.addEventListener('pointermove', onMove, { passive: true });
    html.addEventListener('pointerover', onOver, { passive: true });
    html.addEventListener('pointerdown', onDown, { passive: true });
    html.addEventListener('pointerup', onUp, { passive: true });
    html.addEventListener('pointercancel', onUp, { passive: true });
    html.addEventListener('pointerleave', onLeave);
    html.addEventListener('pointerenter', onEnter);
    apply();
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      if (labelTimer) clearTimeout(labelTimer);
      html.style.cursor = '';
      delete html.dataset.customCursor;
      html.removeEventListener('pointermove', onMove);
      html.removeEventListener('pointerover', onOver);
      html.removeEventListener('pointerdown', onDown);
      html.removeEventListener('pointerup', onUp);
      html.removeEventListener('pointercancel', onUp);
      html.removeEventListener('pointerleave', onLeave);
      html.removeEventListener('pointerenter', onEnter);
    };
  }, []);

  const fixed = {
    position: 'fixed',
    top: 0,
    left: 0,
    pointerEvents: 'none',
    willChange: 'transform',
  } as const;

  return (
    <>
      {/* Hide the system cursor on every element while the custom one is live
          (links carry a UA hand cursor that html-level `none` does not beat). */}
      <style>{`html[data-custom-cursor="on"], html[data-custom-cursor="on"] * { cursor: none !important; }`}</style>

      {/* ring — trails the pointer */}
      <div ref={ringRef} aria-hidden style={{ ...fixed, zIndex: 10000 }}>
        <span
          ref={ringInnerRef}
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            display: 'block',
            width: BASE_RING,
            height: BASE_RING,
            borderRadius: '999px',
            border: '1.25px solid transparent',
            opacity: 0,
            boxSizing: 'border-box',
          }}
        >
          {/* drag state: two chevrons, one each side, in place of the outline */}
          <svg
            ref={chevRef}
            viewBox="0 0 48 48"
            width="100%"
            height="100%"
            fill="none"
            stroke={`rgb(${PAPER})`}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{
              position: 'absolute',
              inset: 0,
              opacity: 0,
              transition: `opacity 180ms ${EASE}`,
              filter: `drop-shadow(0 0 1px rgba(${INK}, 0.6))`,
            }}
          >
            <path d="M15 17 L7 24 L15 31" />
            <path d="M33 17 L41 24 L33 31" />
          </svg>
        </span>
      </div>

      {/* dot — exactly on the pointer */}
      <div ref={dotRef} aria-hidden style={{ ...fixed, zIndex: 10001 }}>
        <span
          ref={dotInnerRef}
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            display: 'block',
            width: 8,
            height: 8,
            borderRadius: '999px',
            background: `rgb(${PAPER})`,
            boxShadow: `0 0 0 1px rgba(${INK}, 0.5)`,
            opacity: 0,
          }}
        />
      </div>

      {/* caption pill */}
      <div
        ref={labelRef}
        aria-hidden
        style={{
          ...fixed,
          willChange: 'transform, opacity',
          display: 'flex',
          alignItems: 'center',
          opacity: 0,
          zIndex: 10002,
          transition: `opacity 150ms ${EASE}`,
        }}
      >
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            padding: '4px 8px',
            borderRadius: 4,
            background: `rgba(${INK}, 0.92)`,
            pointerEvents: 'none',
          }}
        >
          <span
            ref={labelTextRef}
            style={{
              color: 'var(--bone, #F4F0EA)',
              fontFamily: 'var(--font-mono, ui-monospace, monospace)',
              fontSize: '0.6rem',
              fontWeight: 500,
              letterSpacing: '0.18em',
              textTransform: 'uppercase',
              lineHeight: 1,
              whiteSpace: 'nowrap',
            }}
          />
        </span>
      </div>
    </>
  );
}
