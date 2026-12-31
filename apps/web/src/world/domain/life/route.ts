import type { Point3 } from '../camera.ts';

export interface OnRoute {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Where it is going: how much it turns, and how much it climbs. In radians. */
  readonly turn: number;
  readonly climb: number;
}

export interface Route {
  readonly length: number;
  /** At so many metres from its start. A closed route goes on and on. */
  at(metres: number): OnRoute;
  /** The same, for who only asks where that is. It takes a third of the work. */
  place(metres: number): Point3;
}

/**
 * A way over the map, from its points in centimetres: x, y and z, one after another. A closed one
 * comes back to its start.
 */
export function createRoute(centimetres: readonly number[], isClosed: boolean): Route {
  const count = Math.floor(centimetres.length / 3);
  const points = Array.from({ length: count + (isClosed ? 1 : 0) }, (_, index) => {
    const from = (index % count) * 3;
    return {
      x: (centimetres[from] ?? 0) / 100,
      y: (centimetres[from + 1] ?? 0) / 100,
      z: (centimetres[from + 2] ?? 0) / 100,
    };
  });
  const walked = [0];
  for (let index = 1; index < points.length; index++) {
    const [one, other] = [points[index - 1], points[index]];
    if (!one || !other) break;
    walked.push(
      (walked.at(-1) ?? 0) + Math.hypot(other.x - one.x, other.y - one.y, other.z - one.z),
    );
  }
  const length = walked.at(-1) ?? 0;

  function pointAt(metres: number) {
    const along = isClosed
      ? ((metres % length) + length) % length
      : Math.min(length, Math.max(0, metres));
    let [low, high] = [0, points.length - 1];
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      if ((walked[middle] ?? 0) <= along) low = middle;
      else high = middle;
    }
    const [one, other] = [points[low], points[high]];
    if (!one || !other) return { x: 0, y: 0, z: 0 };
    const [start, end] = [walked[low] ?? 0, walked[high] ?? 1];
    const amount = end === start ? 0 : (along - start) / (end - start);
    return {
      x: one.x + (other.x - one.x) * amount,
      y: one.y + (other.y - one.y) * amount,
      z: one.z + (other.z - one.z) * amount,
    };
  }

  return {
    length,
    place: pointAt,
    at(metres) {
      const here = pointAt(metres);
      // It looks a bit ahead and a bit behind, as its wheels do: corners are not corners
      const [front, back] = [pointAt(metres + 0.7), pointAt(metres - 0.5)];
      const [dx, dy, dz] = [front.x - back.x, front.y - back.y, front.z - back.z];
      return {
        ...here,
        turn: Math.atan2(-dz, dx),
        climb: Math.atan2(dy, Math.hypot(dx, dz)),
      };
    },
  };
}
