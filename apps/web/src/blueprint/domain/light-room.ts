import type { Point } from './sheet.ts';
import type { Opening, View } from './view.ts';

/** Where the light may be: what no text covers. */
export interface LightRoom {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

interface Screen {
  readonly width: number;
  readonly height: number;
  /** Where the paper of the page ends, if it has one. */
  readonly paperEnds: number;
  /** On a phone, the window that the page leaves. */
  readonly opening: Opening | null;
}

/** Where there is no text, a part of the circle may leave the screen. */
const beyond = 90;

/**
 * The part of the screen that belongs to the drawing. Null when there is none: on a phone out of the
 * window, and on a computer while one section leaves by a side and the next one comes by the other.
 * Light under a text is only a stain.
 */
export function roomForLight(
  { veilStart, veilEnd, window, alone }: View,
  { width, height, paperEnds, opening }: Screen,
): LightRoom | null {
  if (width <= 760) {
    if (!opening || window < 0.6)
      return alone > 0.5 ? { left: 0, right: width, top: 0, bottom: height } : null;
    return {
      left: 0,
      right: width,
      top: opening.centre - opening.height / 2,
      bottom: opening.centre + opening.height / 2,
    };
  }
  const rows = { top: -beyond, bottom: height * 0.94 };
  if (paperEnds > 0) return { left: paperEnds, right: width + beyond, ...rows };
  if (alone > 0.5) return { left: -beyond, right: width + beyond, ...rows };
  if (Math.abs(veilStart - veilEnd) < 0.7) return null;
  return veilStart > veilEnd
    ? { left: width * 0.46, right: width + beyond, ...rows }
    : { left: -beyond, right: width * 0.52, ...rows };
}

/** As far as the last dot of its edge. */
const reach = 1.18;

/** The closest point where a circle of light touches no text. */
export function insideRoom(point: Point, room: LightRoom, radius: number): Point {
  const margin = radius * reach;
  const fit = (value: number, from: number, to: number) =>
    to - from < margin * 2
      ? (from + to) / 2
      : Math.min(to - margin, Math.max(from + margin, value));
  return { x: fit(point.x, room.left, room.right), y: fit(point.y, room.top, room.bottom) };
}
