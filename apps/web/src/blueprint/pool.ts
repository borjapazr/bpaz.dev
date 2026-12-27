import type { Light } from './domain/light.ts';
import { lantern, type Point } from './domain/sheet.ts';
import type { Opening, Placement } from './domain/view.ts';

/** Places that the light visits when nobody guides it, on the sheet. */
const walk: readonly Point[] = [
  { x: 1590, y: 360 },
  { x: 960, y: 350 },
  { x: 1310, y: 570 },
  { x: 1240, y: 170 },
  { x: 1420, y: 270 },
  { x: 460, y: 470 },
  { x: 1880, y: 530 },
];
const secondsPerPlace = 3.6;

export interface PoolGoal {
  /** The cursor, when it is the one who holds the light. */
  readonly cursor: Point | null;
  /** What the text is talking about, on the sheet. */
  readonly spot: Point | null;
}

export interface Where {
  readonly placement: Placement;
  readonly width: number;
  readonly height: number;
  /** The light only visits what is between these, away from the texts. */
  readonly from: number;
  readonly band: Opening;
}

/** The circle of light: how it goes from one place to another, and how strong it is. */
export interface Pool {
  readonly strength: number;
  move(now: number, elapsed: number, goal: PoolGoal, where: Where): Light;
}

export function createPool(calm: boolean): Pool {
  let strength = 0;
  let onSheet: Point | null = null;
  let onScreen: Point | null = null;
  return {
    get strength() {
      return strength;
    },
    move(now, elapsed, { cursor, spot }, where) {
      const { placement, width, height } = where;
      const goal = cursor ?? (spot ? toScreen(spot, placement) : nextStop(now, where));
      // When the drawing moves the light goes with it, unless somebody is holding it
      const from = (cursor ? onScreen : onSheet && toScreen(onSheet, placement)) ?? goal;
      const pace = cursor ? 8 : spot ? 3.4 : 1.9;
      const step = calm ? 1 : 1 - Math.exp(-elapsed * pace);
      const pool = { x: from.x + (goal.x - from.x) * step, y: from.y + (goal.y - from.y) * step };
      onScreen = pool;
      onSheet = toSheet(pool, placement);
      strength += (1 - strength) * (calm ? 1 : 1 - Math.exp(-elapsed * 2.4));
      const radius = Math.min(236, Math.max(108, Math.min(width, height) * 0.215));
      return {
        source: toScreen(lantern, placement),
        pool,
        radius: radius * (cursor || spot ? 1 : 0.8),
      };
    },
  };
}

/** The light only visits what is on the screen, away from the text. */
function nextStop(now: number, { placement, width, from, band }: Where): Point {
  const visible = walk
    .map((point) => toScreen(point, placement))
    .filter(
      ({ x, y }) => x > from && x < width * 0.92 && Math.abs(y - band.centre) < band.height / 2,
    );
  const stop = visible[Math.floor(now / 1000 / secondsPerPlace) % Math.max(1, visible.length)];
  return stop ?? toScreen(lantern, placement);
}

function toScreen(point: Point, { scale, x, y }: Placement): Point {
  return { x: x + point.x * scale, y: y + point.y * scale };
}

function toSheet(point: Point, { scale, x, y }: Placement): Point {
  return { x: (point.x - x) / scale, y: (point.y - y) / scale };
}
