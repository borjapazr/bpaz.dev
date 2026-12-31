import type { Primitive } from '@gltf-transform/core';

import { Ground, keyOf } from './ground.ts';

/** How much air there is under a road. With less, the ground comes through it once both of them are packed for the web. */
const air = 0.02;
/** Over it, more than this is not a hump: it is a bank, or what is on top of a tunnel. */
const hump = 0.06;
const aside = 0.2;
const sides = [
  [aside, 0],
  [-aside, 0],
  [0, aside],
  [0, -aside],
] as const;

type Spot = readonly [x: number, y: number, z: number];

/** Spots all over what is flat, near enough for no hump to be between two of them. */
function* spotsOn(primitive: Primitive): Generator<Spot> {
  const position = primitive.getAttribute('POSITION');
  const order = primitive.getIndices();
  const count = order?.getCount() ?? position?.getCount() ?? 0;
  for (let first = 0; first < count; first += 3) {
    const [from = [], one = [], other = []] = [0, 1, 2].map(
      (corner) =>
        position?.getElement(order?.getScalar(first + corner) ?? first + corner, []) ?? [],
    );
    const [x = 0, y = 0, z = 0] = from;
    const [ux, uy, uz] = [(one[0] ?? 0) - x, (one[1] ?? 0) - y, (one[2] ?? 0) - z];
    const [vx, vy, vz] = [(other[0] ?? 0) - x, (other[1] ?? 0) - y, (other[2] ?? 0) - z];
    const up = uz * vx - ux * vz;
    const size = Math.hypot(uy * vz - uz * vy, up, ux * vy - uy * vx);
    if (size < 1e-6 || up / size < 0.9) continue;
    const steps = Math.ceil(Math.max(Math.hypot(ux, uz), Math.hypot(vx, vz)) / 0.08);
    for (let step = 0; step <= steps; step++) {
      for (let next = 0; next + step <= steps; next++) {
        const [u, v] = [step / steps, next / steps];
        yield [x + ux * u + vx * v, y + uy * u + vy * v, z + uz * u + vz * v];
      }
    }
  }
}

/**
 * Between two points of a road, the ground can be a hump that comes over it: there were patches of earth on the asphalt of
 * the campus, and grass across a track. It says how much each point of the ground has to go down. At the edges of the road
 * nothing does, and the grass comes a little over them.
 */
export function humpsUnder(
  ground: Ground,
  laid: readonly Primitive[],
): (x: number, z: number) => number {
  const floor = new Ground();
  for (const primitive of laid) floor.add(primitive);
  const isInside = ([x, y, z]: Spot) =>
    sides.every(([east, south]) => floor.has(x + east, y, z + south, 0.3));
  const lower = new Map<string, number>();
  for (const primitive of laid) {
    for (const spot of spotsOn(primitive)) {
      const [x, y, z] = spot;
      const over = (ground.at(x, z) ?? -Infinity) - (y - air);
      if (over <= 0 || over > air + hump || !isInside(spot)) continue;
      // The face goes down as it is, so it takes its three corners with it
      for (const corner of ground.cornersAt(x, z)) {
        const key = keyOf(...corner);
        lower.set(key, Math.max(lower.get(key) ?? 0, over));
      }
    }
  }
  return (x, z) => lower.get(keyOf(x, z)) ?? 0;
}
