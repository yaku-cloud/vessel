import { useId } from 'react';
import {
  MARK_H,
  MARK_LEVEL_Y,
  MARK_OUTLINE,
  MARK_SERIFS,
  MARK_SERIF_STROKE,
  MARK_STROKE_L,
  MARK_STROKE_R,
  MARK_TILT_DEG,
  MARK_W,
} from './wordmark-geometry';

const [A, B, C] = MARK_OUTLINE;
const CLIP_D = `M${A[0]} ${A[1]} L${B[0]} ${B[1]} L${C[0]} ${C[1]} Z`;

/**
 * VESSEL — the V is a glass with liquid in it, so the name and the object are
 * the same drawing. Instrument Serif capitals, open tracking. On hover the
 * liquid in the V rocks once (CSS, `.wordmark` in globals.css).
 */
export function Wordmark({ className = '', size }: { className?: string; size?: string }) {
  const clipId = useId();
  return (
    <span
      className={`wordmark ${className}`}
      style={size ? { fontSize: size } : undefined}
      role="img"
      aria-label="Vessel"
    >
      <svg
        className="wordmark-v"
        viewBox={`0 0 ${MARK_W} ${MARK_H}`}
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <clipPath id={clipId}>
            <path d={CLIP_D} />
          </clipPath>
        </defs>
        <g clipPath={`url(#${clipId})`}>
          <rect
            className="wordmark-liquid"
            x={-4}
            y={MARK_LEVEL_Y}
            width={MARK_W + 8}
            height={MARK_H}
            fill="currentColor"
            style={{
              transformOrigin: `${MARK_W / 2}px ${MARK_LEVEL_Y}px`,
              transform: `rotate(${MARK_TILT_DEG}deg)`,
            }}
          />
        </g>
        <path
          d={`M${A[0]} ${A[1]} L${B[0]} ${B[1]}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={MARK_STROKE_L}
          strokeLinecap="round"
        />
        <path
          d={`M${B[0]} ${B[1]} L${C[0]} ${C[1]}`}
          fill="none"
          stroke="currentColor"
          strokeWidth={MARK_STROKE_R}
          strokeLinecap="round"
        />
        {MARK_SERIFS.map(([x1, x2]) => (
          <path
            key={x1}
            d={`M${x1} ${A[1]} H${x2}`}
            stroke="currentColor"
            strokeWidth={MARK_SERIF_STROKE}
            strokeLinecap="round"
          />
        ))}
      </svg>
      <span aria-hidden="true" className="wordmark-text">
        ESSEL
      </span>
    </span>
  );
}
