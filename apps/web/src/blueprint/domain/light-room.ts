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
  /** From where on there is country to see: the sheet has an end, and over it there is only sky. */
  readonly countryStarts: number;
  /** What is at each side of the page on a big screen, where it stays in the middle. */
  readonly margin: number;
  /** How much bigger than on a laptop everything is. */
  readonly proportion: number;
}

/** Where there is no text, a part of the circle may leave the screen. */
const beyond = 90;
/** What a text takes on the home page, with a bit of air: a part of the screen, up to what is good to read. */
const textIn = (width: number, proportion: number): number =>
  Math.min(600 * proportion, width * 0.41);
/** In less than this the circle would be cut by a straight edge. */
const narrowest = 400;

/**
 * The part of the screen that belongs to the drawing. Null when there is none: on a phone out of the
 * window, and on a computer while one section leaves by a side and the next one comes by the other.
 * Light under a text is only a stain.
 */
export function roomForLight(
  { veilStart, veilEnd, alone }: View,
  {
    width,
    height,
    paperEnds,
    listEnds,
    opening,
    countryStarts,
    covered,
    margin,
    proportion,
  }: Screen,
): LightRoom | null {
  if (width <= 760) {
    if (!opening) return alone > 0.5 ? { left: 0, right: width, top: 0, bottom: height } : null;
    const bottom = opening.centre + opening.height / 2;
    const top = opening.centre - opening.height / 2;
    return { left: 0, right: width, top: Math.min(bottom, Math.max(top, countryStarts)), bottom };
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
    ? {
        left: Math.max(width * 0.46, margin + textIn(width, proportion)),
        right: width + beyond,
        ...rows,
      }
    : {
        left: -beyond,
        right: Math.min(width * 0.52, width - margin - textIn(width, proportion)),
        ...rows,
      };
}

/** How far something is out of a line, and nothing if it is inside. */
const out = (value: number, from: number, to: number) => Math.max(from - value, 0, value - to);

/**
 * Of the places where the light may stop, the ones where it fits. When there is none, as in a window that is almost
 * gone, the nearest one: a light over nothing is a stain, and what is half seen is still something.
 */
export function stopsIn(
  room: LightRoom,
  places: readonly Point[],
  radius: number,
): readonly Point[] {
  const fitting = places.filter(
    ({ x, y }) =>
      x > room.left + radius * 0.8 &&
      x < room.right - radius * 0.5 &&
      y > room.top + radius * 0.5 &&
      y < room.bottom - radius * 0.5,
  );
  if (fitting.length > 0) return fitting;
  const farFrom = ({ x, y }: Point) =>
    Math.hypot(out(x, room.left, room.right), out(y, room.top, room.bottom));
  return places.toSorted((one, other) => farFrom(one) - farFrom(other)).slice(0, 1);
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
