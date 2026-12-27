import type { Light } from './light.ts';
import type { Point } from './sheet.ts';

/** The dots with which the world comes out of the drawing. They belong to the paper, not to the light. */
export interface Dot {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
}

/** Between dots, in pixels. A texture, but one that can be seen. On a phone the circle is small. */
const gapOn = (width: number): number => (width <= 760 ? 4.5 : 7);
/** From half of the diagonal of its square and what it is out of place, a dot leaves no paper. */
const whole = 0.98;
/** Inside this part of the circle there is only world, and nothing to calculate. */
export const solid = 0.7;
const faintest = 0.04;

const smooth = (from: number, to: number, value: number): number => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** Always the same for the same square, so that a dot does not jump when the light moves. */
function chance(column: number, row: number, turn: number): number {
  const mixed = Math.sin(column * 127.1 + row * 311.7 + turn * 74.7) * 43_758.5453;
  return mixed - Math.floor(mixed);
}

/**
 * How much world there is at a point, from 0 to 1. Next to the lantern there is none, it grows
 * along the beam, it is whole in the circle, and it comes apart again at its edge.
 */
export function worldAt({ source, pool, radius }: Light, point: Point): number {
  const fromPool = Math.hypot(point.x - pool.x, point.y - pool.y) / radius;
  const inPool = 1 - smooth(solid, 1.14, fromPool);
  const length = Math.hypot(pool.x - source.x, pool.y - source.y);
  if (length <= radius || inPool === 1) return inPool;
  const [ux, uy] = [(pool.x - source.x) / length, (pool.y - source.y) / length];
  const along = (point.x - source.x) * ux + (point.y - source.y) * uy;
  if (along <= 0 || along > length) return inPool;
  const aside = Math.abs((point.x - source.x) * uy - (point.y - source.y) * ux);
  // The sides are the tangents of the circle and, from where they touch it, the circle itself. Without
  // the second part, with the lantern next to it, the light is a square
  const left = length - along;
  const touches = (length ** 2 - radius ** 2) / length;
  const half =
    along < touches
      ? (along * radius) / Math.sqrt(length ** 2 - radius ** 2)
      : Math.sqrt(Math.max(1, radius ** 2 - left ** 2));
  const inBeam =
    smooth(0.1, 1, along / (length - radius * 0.35)) * (1 - smooth(0.45, 1, aside / half));
  return Math.max(inPool, inBeam);
}

/**
 * Every dot that the light opens. `origin` is where the paper begins, so that they travel with the
 * drawing, and `strength` is how much the light is on: with little, only the most eager ones open.
 */
export function* dotsIn(
  light: Light,
  origin: Point,
  screen: { readonly width: number; readonly height: number },
  strength: number,
): Generator<Dot> {
  const { source, pool, radius } = light;
  const gap = gapOn(screen.width);
  const reach = radius * 1.15;
  const hasBeam = Math.hypot(pool.x - source.x, pool.y - source.y) > radius;
  const [startX, startY] = hasBeam ? [source.x, source.y] : [pool.x, pool.y];
  const left = Math.max(-gap, Math.min(pool.x - reach, startX));
  const right = Math.min(screen.width + gap, Math.max(pool.x + reach, startX));
  const top = Math.max(-gap, Math.min(pool.y - reach, startY));
  const bottom = Math.min(screen.height + gap, Math.max(pool.y + reach, startY));
  const columns = [
    Math.floor((left - origin.x) / gap),
    Math.ceil((right - origin.x) / gap),
  ] as const;
  const rows = [Math.floor((top - origin.y) / gap), Math.ceil((bottom - origin.y) / gap)] as const;
  for (let row = rows[0]; row <= rows[1]; row++) {
    for (let column = columns[0]; column <= columns[1]; column++) {
      const x = origin.x + (column + 0.5 + (chance(column, row, 1) - 0.5) * 0.7) * gap;
      const y = origin.y + (row + 0.5 + (chance(column, row, 2) - 0.5) * 0.7) * gap;
      const world = worldAt(light, { x, y }) * strength;
      if (
        world < faintest ||
        (x - pool.x) ** 2 + (y - pool.y) ** 2 < (radius * (solid - 0.06)) ** 2
      ) {
        continue;
      }
      // Each one waits for its own moment to open, and then grows until it touches the others
      const open = smooth(0, 0.42, world - chance(column, row, 3) * 0.6);
      if (open > 0.02) yield { x, y, radius: open * whole * gap };
    }
  }
}
