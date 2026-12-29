import { insideRoom, type LightRoom } from './domain/light-room.ts';
import type { Light } from './domain/light.ts';
import { lantern, type Point } from './domain/sheet.ts';
import type { Placement } from './domain/view.ts';

/** Places that the light visits when nobody guides it, on the sheet. */
export const roundTheCountry: readonly Point[] = [
  { x: 1590, y: 360 },
  { x: 960, y: 350 },
  { x: 1310, y: 570 },
  { x: 1240, y: 170 },
  { x: 1420, y: 270 },
  // At sea it stops on something: a circle of water alone says nothing
  { x: 740, y: 560 },
  { x: 615, y: 475 },
  { x: 404, y: 462 },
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
  /** What it visits when nobody guides it. */
  readonly walk: readonly Point[];
  readonly width: number;
  readonly height: number;
  /** How much bigger than on a laptop everything is. */
  readonly proportion: number;
  /** Null when there is nowhere to put it: then it goes out. */
  readonly room: LightRoom | null;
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
      const { placement, width, height, proportion, room } = where;
      const wanted = room ? 1 : 0;
      // It goes out faster than it lights up: a text is coming
      strength += (wanted - strength) * (calm ? 1 : 1 - Math.exp(-elapsed * (room ? 2.4 : 7)));
      const whole = Math.min(236 * proportion, Math.max(108, Math.min(width, height) * 0.215));
      const radius = whole * (cursor || spot ? 1 : 0.8) * (0.55 + 0.45 * strength);
      const free = cursor ?? (spot ? toScreen(spot, placement) : nextStop(now, where, radius));
      const goal = room ? insideRoom(free, room, radius) : (onScreen ?? free);
      // When the drawing moves the light goes with it, unless somebody is holding it. And if it was out,
      // it is born where it has to be, and nobody sees it cross the page
      const isBorn = strength < 0.12 && room !== null;
      const from =
        (isBorn ? goal : cursor ? onScreen : onSheet && toScreen(onSheet, placement)) ?? goal;
      const pace = cursor ? 8 : spot ? 3.4 : 1.9;
      const step = calm ? 1 : 1 - Math.exp(-elapsed * pace);
      const moved = { x: from.x + (goal.x - from.x) * step, y: from.y + (goal.y - from.y) * step };
      const pool = room ? insideRoom(moved, room, radius) : moved;
      onScreen = pool;
      onSheet = toSheet(pool, placement);
      return { source: toScreen(lantern, placement), pool, radius };
    },
  };
}

/** The light only visits what fits whole in its room. */
function nextStop(now: number, { placement, walk, room }: Where, radius: number): Point {
  const visible = walk
    .map((point) => toScreen(point, placement))
    .filter(
      ({ x, y }) =>
        room &&
        x > room.left + radius * 0.8 &&
        x < room.right - radius * 0.5 &&
        y > room.top + radius * 0.5 &&
        y < room.bottom - radius * 0.5,
    );
  const stop = visible[Math.floor(now / 1000 / secondsPerPlace) % Math.max(1, visible.length)];
  return stop ?? toScreen(lantern, placement);
}

function toScreen(point: Point, { scale, x, y }: Placement): Point {
  return { x: x + point.x * scale, y: y + point.y * scale };
}

export function toSheet(point: Point, { scale, x, y }: Placement): Point {
  return { x: (point.x - x) / scale, y: (point.y - y) / scale };
}
