import type { Point3 } from './camera.ts';

/** A turn in space, as a quaternion. */
export interface Turn {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly w: number;
}

export const noTurn: Turn = { x: 0, y: 0, z: 0, w: 1 };

/** The first one plus so many times the second. */
export const add = (a: Point3, b: Point3, times = 1): Point3 => ({
  x: a.x + b.x * times,
  y: a.y + b.y * times,
  z: a.z + b.z * times,
});

export const scale = (a: Point3, times: number): Point3 => ({
  x: a.x * times,
  y: a.y * times,
  z: a.z * times,
});

export const dot = (a: Point3, b: Point3): number => a.x * b.x + a.y * b.y + a.z * b.z;

export const cross = (a: Point3, b: Point3): Point3 => ({
  x: a.y * b.z - a.z * b.y,
  y: a.z * b.x - a.x * b.z,
  z: a.x * b.y - a.y * b.x,
});

export const lengthOf = (a: Point3): number => Math.hypot(a.x, a.y, a.z);

export const mix = (a: Point3, b: Point3, amount: number): Point3 => add(a, add(b, a, -1), amount);

export function turnAround(axis: Point3, angle: number): Turn {
  const half = Math.sin(angle / 2);
  return { x: axis.x * half, y: axis.y * half, z: axis.z * half, w: Math.cos(angle / 2) };
}

export const undo = ({ x, y, z, w }: Turn): Turn => ({ x: -x, y: -y, z: -z, w });

/** First the second one, and then the first. */
export function join(a: Turn, b: Turn): Turn {
  const x = a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y;
  const y = a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x;
  const z = a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w;
  const w = a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z;
  const size = Math.hypot(x, y, z, w) || 1;
  return { x: x / size, y: y / size, z: z / size, w: w / size };
}

export function rotate(turn: Turn, point: Point3): Point3 {
  const half = cross(turn, point);
  return add(add(point, half, 2 * turn.w), cross(turn, half), 2);
}

/** How alike two turns are: 1 when they are the same one. */
export const likeness = (a: Turn, b: Turn): number =>
  Math.abs(a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w);

/** From one turn to another by the shortest way. */
export function between(a: Turn, b: Turn, amount: number): Turn {
  const isFar = a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w < 0;
  const alike = likeness(a, b);
  const angle = Math.acos(Math.min(1, alike));
  const isNear = angle < 1e-4;
  const before = isNear ? 1 - amount : Math.sin((1 - amount) * angle) / Math.sin(angle);
  const after = (isNear ? amount : Math.sin(amount * angle) / Math.sin(angle)) * (isFar ? -1 : 1);
  return {
    x: a.x * before + b.x * after,
    y: a.y * before + b.y * after,
    z: a.z * before + b.z * after,
    w: a.w * before + b.w * after,
  };
}

/** A box, from one corner to the opposite one. */
export interface Box {
  readonly from: Point3;
  readonly to: Point3;
}

/** How far a look has to go to find a box, or null if it never does. */
export function reachBox(eye: Point3, way: Point3, { from, to }: Box): number | null {
  let enters = 0;
  let leaves = Infinity;
  for (const axis of ['x', 'y', 'z'] as const) {
    const step = way[axis];
    if (Math.abs(step) < 1e-9) {
      if (eye[axis] < from[axis] || eye[axis] > to[axis]) return null;
      continue;
    }
    const one = (from[axis] - eye[axis]) / step;
    const other = (to[axis] - eye[axis]) / step;
    enters = Math.max(enters, Math.min(one, other));
    leaves = Math.min(leaves, Math.max(one, other));
  }
  return enters <= leaves ? enters : null;
}

/** How far a look has to go to find a ball, or null if it never does. */
export function reachBall(eye: Point3, way: Point3, centre: Point3, radius: number): number | null {
  const to = add(centre, eye, -1);
  const along = dot(to, way);
  const aside = Math.sqrt(Math.max(0, dot(to, to) - along ** 2));
  return along < 0 || aside > radius ? null : along - Math.sqrt(radius ** 2 - aside ** 2);
}
