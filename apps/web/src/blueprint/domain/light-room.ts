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
  /** Next to the paper there may be a list of what it has. Where it ends, or nothing. */
  readonly listEnds: number;
  /** Where something opaque ends that is wider than its side, or nothing. */
  readonly covered: number;
  /** On a phone, the window that the page leaves. */
  readonly opening: Opening | null;
}

/** Where there is no text, a part of the circle may leave the screen. */
const beyond = 90;
/** In less than this the circle would be cut by a straight edge. */
const narrowest = 400;

/**
 * The part of the screen that belongs to the drawing. Null when there is none: on a phone out of the
 * window, and on a computer while one section leaves by a side and the next one comes by the other.
 * Light under a text is only a stain.
 */
export function roomForLight(
  { veilStart, veilEnd, alone }: View,
  { width, height, paperEnds, listEnds, opening, covered }: Screen,
): LightRoom | null {
  if (width <= 760) {
    if (!opening) return alone > 0.5 ? { left: 0, right: width, top: 0, bottom: height } : null;
    return {
      left: 0,
      right: width,
      top: opening.centre - opening.height / 2,
      bottom: opening.centre + opening.height / 2,
    };
  }
  const rows = { top: -beyond, bottom: height * 0.94 };
  if (paperEnds > 0) {
    const top = listEnds > 0 ? listEnds : rows.top;
    return { left: paperEnds, right: width + beyond, top, bottom: rows.bottom };
  }
  if (covered > width * 0.46)
    return width - covered < narrowest ? null : { left: covered, right: width + beyond, ...rows };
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
