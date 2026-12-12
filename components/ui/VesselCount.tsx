'use client';

import { useEffect, useState } from 'react';

/**
 * Tiny vessel in the header that fills as things are added — local state
 * only (a `vessel:add` CustomEvent from the buy block, no provider, no
 * cart). Three drops fills it; the count lives for the session.
 */
export function VesselCount() {
  const [count, setCount] = useState(0);
  const [color, setColor] = useState('#B8CCDB');
  const [pulse, setPulse] = useState(false);

  useEffect(() => {
    const onAdd = (e: Event) => {
      const detail = (e as CustomEvent<{ color?: string }>).detail;
      if (detail?.color) setColor(detail.color);
      setCount((c) => Math.min(3, c + 1));
      setPulse(true);
      window.setTimeout(() => setPulse(false), 450);
    };
    window.addEventListener('vessel:add', onAdd);
    return () => window.removeEventListener('vessel:add', onAdd);
  }, []);

  const pct = count === 0 ? 0 : 26 + (count / 3) * 62; // % of the body filled

  return (
    <span
      data-nav-vessel
      data-count={count}
      aria-label={count === 0 ? 'Vessel is empty' : `In the vessel: ${count}`}
      title={count === 0 ? 'Vessel is empty' : `In the vessel: ${count}`}
      className={`relative mr-1 inline-block h-[22px] w-[15px] shrink-0 rounded-[2px_2px_3px_3px] border border-paper/45 transition-transform duration-200 ${
        pulse ? 'scale-125' : 'scale-100'
      }`}
      style={{ transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)' }}
    >
      {/* cap */}
      <span
        aria-hidden="true"
        className="absolute -top-[3px] left-1/2 h-[3px] w-[7px] -translate-x-1/2 rounded-t-[1px] bg-paper/55"
      />
      {/* fill */}
      <span
        aria-hidden="true"
        className="absolute inset-x-[1px] bottom-[1px] rounded-[1px] transition-[height] duration-500"
        style={{
          height: `${pct}%`,
          background: color,
          opacity: 0.85,
          transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      />
    </span>
  );
}
