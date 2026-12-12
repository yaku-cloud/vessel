/**
 * The Vessel mark: a serif "V" that is also a vessel — a conical glass with a
 * level of liquid in it (thick left stroke, hairline right stroke, serifs on
 * the arms, like the capital in Instrument Serif). One geometry, drawn twice:
 * as SVG in the header (Wordmark.tsx) and with canvas calls on the 3D bottle
 * label (vessel-bottle.ts), so the two can never drift apart.
 *
 * Coordinates are in a 19 × 21 box. Arm tops at y=1.2, point at (9.5, 19.8).
 */
export const MARK_W = 19;
export const MARK_H = 21;
/** Glass outline: left arm top → point → right arm top. */
export const MARK_OUTLINE: [number, number][] = [
  [2.6, 1.2],
  [9.5, 19.8],
  [16.4, 1.2],
];
/** Stroke weights: thick left arm, hairline right arm (the serif V contrast). */
export const MARK_STROKE_L = 2.3;
export const MARK_STROKE_R = 1.05;
/** Arm-top serifs, [x1, x2] at y=1.2. */
export const MARK_SERIFS: [number, number][] = [
  [0.2, 5.4],
  [13.8, 18.8],
];
export const MARK_SERIF_STROKE = 1.05;
/** Liquid surface where it crosses the walls (before tilt). */
export const MARK_LEVEL_Y = 8.4;
/** Resting tilt of the surface, degrees — a hint that it moves. */
export const MARK_TILT_DEG = -6;
