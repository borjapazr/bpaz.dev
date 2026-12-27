import type { Point3 } from '../camera.ts';
import { add, lengthOf, mix, scale } from '../vector.ts';
import { createRoute, type Route } from './route.ts';

type Place = readonly [x: number, y: number, z: number];

const leg = (one: Point3, other: Point3) =>
  Math.max(1e-4, Math.sqrt(lengthOf(add(other, one, -1))));

/**
 * Between the second and the third of four points, with no loops where they are close together: the
 * curve of Catmull and Rom, with the time of each leg as the square root of its length.
 */
function between([a, b, c, d]: readonly [Point3, Point3, Point3, Point3], amount: number): Point3 {
  const [ta, tb] = [0, leg(a, b)];
  const tc = tb + leg(b, c);
  const td = tc + leg(c, d);
  const now = tb + (tc - tb) * amount;
  const at = (one: Point3, other: Point3, from: number, to: number) =>
    mix(one, other, (now - from) / (to - from));
  const [ab, bc, cd] = [at(a, b, ta, tb), at(b, c, tb, tc), at(c, d, tc, td)];
  return at(at(ab, bc, ta, tc), at(bc, cd, tb, td), tb, tc);
}

/** A way that goes smoothly through a few points of the map, in metres. A closed one comes back. */
export function smoothRoute(places: readonly Place[], isClosed: boolean, each = 0.6): Route {
  const points = places.map(([x, y, z]) => ({ x, y, z }));
  const { length } = points;
  const pointAt = (index: number): Point3 => {
    const own = points[isClosed ? (index + length) % length : index];
    if (own) return own;
    // Before the first one and after the last one of an open way, as if it went straight on
    const [end, next] = index < 0 ? [points[0], points[1]] : [points.at(-1), points.at(-2)];
    const last = end ?? { x: 0, y: 0, z: 0 };
    return add(scale(last, 2), next ?? last, -1);
  };
  const legs = isClosed ? length : length - 1;
  const smooth = Array.from({ length: legs }, (_, first) => {
    const four = [
      pointAt(first - 1),
      pointAt(first),
      pointAt(first + 1),
      pointAt(first + 2),
    ] as const;
    const steps = Math.max(1, Math.ceil(lengthOf(add(four[2], four[1], -1)) / each));
    return Array.from({ length: steps }, (__, step) => between(four, step / steps));
  }).flat();
  if (!isClosed) smooth.push(pointAt(length - 1));
  return createRoute(
    smooth.flatMap(({ x, y, z }) => [x * 100, y * 100, z * 100]),
    isClosed,
  );
}
