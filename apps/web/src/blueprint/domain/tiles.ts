import { type Point, sheet, sheets } from './sheet.ts';

/**
 * The coloured country again, much closer and in pieces. The sheets are enough for a phone and for a modest screen. On a
 * good one they are blurred, and all of it in detail would weigh too much: only what the light is going to show travels.
 */
export interface Tile {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

const across = 400;
const down = 500;

export const tiles: readonly Tile[] = Array.from(
  { length: (sheets.east.to / across) * (sheet.height / down) },
  (_, index) => {
    const columns = sheets.east.to / across;
    const column = index % columns;
    const row = Math.floor(index / columns);
    return {
      id: `${column}-${row}`,
      x: column * across,
      y: row * down,
      width: across,
      height: down,
    };
  },
);

/** Pixels that each picture has for one unit of the sheet. */
export const detail = { sheet: 1.5, tile: 3.2 } as const;
/** Up to here nobody notices that a picture is being made bigger. */
export const unnoticed = 1.25;
/** The most that a circle can touch at once. */
export const mostTiles = 6;

/** The pieces that a circle of light touches, with the ones that fill most of it first. */
export function tilesUnder(centre: Point, radius: number): readonly Tile[] {
  return tiles
    .map((tile) => ({ tile, away: distanceTo(tile, centre) }))
    .filter(({ away }) => away < radius)
    .toSorted((one, other) => one.away - other.away)
    .slice(0, mostTiles)
    .map(({ tile }) => tile);
}

/** From a point to the nearest one of a piece. Zero inside it. */
function distanceTo({ x, y, width, height }: Tile, point: Point): number {
  const besides = Math.max(x - point.x, 0, point.x - x - width);
  const over = Math.max(y - point.y, 0, point.y - y - height);
  return Math.hypot(besides, over);
}
