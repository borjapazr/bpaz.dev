import type { Primitive } from '@gltf-transform/core';

import { heaped, levelled, trenches } from './amendments.ts';
import { distanceTo } from './shapes.ts';

const smooth = (value: number) => {
  const amount = Math.min(1, Math.max(0, value));
  return amount * amount * (3 - 2 * amount);
};

/** Where the ground is after the works. */
export function worked(x: number, y: number, z: number): number {
  let height = y;
  for (const { where, height: flat, bank } of levelled) {
    const away = distanceTo(where, x, z);
    if (away < bank) height = flat + (height - flat) * smooth(away / bank);
  }
  for (const { where, up, top, bank } of heaped) {
    const away = distanceTo(where, x, z);
    if (away < bank)
      height = Math.max(height, Math.min(top, height + up * (1 - smooth(away / bank))));
  }
  for (const { from, to, width, fills } of trenches) {
    const [east, south] = [to[0] - from[0], to[2] - from[2]];
    const length = Math.hypot(east, south);
    const along = ((x - from[0]) * east + (z - from[2]) * south) / length;
    const aside = Math.abs((x - from[0]) * south - (z - from[2]) * east) / length - width / 2;
    if (along < -0.4 || along > length + 0.4 || aside > 1) continue;
    const low = from[1] + (to[1] - from[1]) * Math.min(1, Math.max(0, along / length));
    if (height > low || fills) height = low + (height - low) * smooth(aside);
  }
  return height;
}

const cell = 1;

interface Face {
  readonly height: number;
  readonly index: number;
}

/** The ground as a surface that can be asked for its height. */
export class Ground {
  readonly #triangles: number[][] = [];
  readonly #cells = new Map<string, number[]>();

  add(primitive: Primitive): void {
    const position = primitive.getAttribute('POSITION');
    const order = primitive.getIndices();
    if (!position) return;
    const count = order?.getCount() ?? position.getCount();
    for (let first = 0; first < count; first += 3) {
      const corners = [0, 1, 2].flatMap((corner) =>
        position.getElement(order?.getScalar(first + corner) ?? first + corner, []),
      );
      const index = this.#triangles.push(corners) - 1;
      const [x1 = 0, , z1 = 0, x2 = 0, , z2 = 0, x3 = 0, , z3 = 0] = corners;
      for (let i = Math.floor(Math.min(x1, x2, x3)); i <= Math.floor(Math.max(x1, x2, x3)); i++) {
        for (let j = Math.floor(Math.min(z1, z2, z3)); j <= Math.floor(Math.max(z1, z2, z3)); j++) {
          const key = `${i / cell},${j / cell}`;
          const known = this.#cells.get(key);
          if (known) known.push(index);
          else this.#cells.set(key, [index]);
        }
      }
    }
  }

  /** The highest there, or null outside the map. */
  at(x: number, z: number): number | null {
    return this.#highest(x, z)?.height ?? null;
  }

  /** Where the corners of that face are. */
  cornersAt(x: number, z: number): readonly (readonly [x: number, z: number])[] {
    const [ax = 0, , az = 0, bx = 0, , bz = 0, cx = 0, , cz = 0] =
      this.#triangles[this.#highest(x, z)?.index ?? -1] ?? [];
    return [
      [ax, az],
      [bx, bz],
      [cx, cz],
    ];
  }

  /** Whether some of it is there at that height, whatever there is over it: a yard has roofs next to it. */
  has(x: number, y: number, z: number, near: number): boolean {
    return this.#facesAt(x, z).some(({ height }) => Math.abs(height - y) < near);
  }

  #highest(x: number, z: number): Face | undefined {
    return this.#facesAt(x, z).reduce<Face | undefined>(
      (highest, face) => (highest && highest.height >= face.height ? highest : face),
      undefined,
    );
  }

  #facesAt(x: number, z: number): readonly Face[] {
    return (this.#cells.get(`${Math.floor(x)},${Math.floor(z)}`) ?? []).flatMap((index) => {
      const [ax = 0, ay = 0, az = 0, bx = 0, by = 0, bz = 0, cx = 0, cy = 0, cz = 0] =
        this.#triangles[index] ?? [];
      const area = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
      if (Math.abs(area) < 1e-9) return [];
      const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / area;
      const v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / area;
      if (u < -1e-4 || v < -1e-4 || u + v > 1.0001) return [];
      return [{ height: u * ay + v * by + (1 - u - v) * cy, index }];
    });
  }
}

/** The same point in every triangle that touches it. */
export const keyOf = (x: number, z: number) => `${Math.round(x * 1000)},${Math.round(z * 1000)}`;

/** Moves the points of the ground to their new height, and turns their normals to match. */
export function digGround(
  primitives: readonly Primitive[],
  heightOf: (x: number, y: number, z: number) => number,
): number {
  const touched = new Set<string>();
  for (const primitive of primitives) {
    const position = primitive.getAttribute('POSITION');
    if (!position) continue;
    for (let index = 0; index < position.getCount(); index++) {
      const [x = 0, y = 0, z = 0] = position.getElement(index, []);
      const height = heightOf(x, y, z);
      if (Math.abs(height - y) < 1e-4) continue;
      position.setElement(index, [x, height, z]);
      touched.add(keyOf(x, z));
    }
  }
  // Neighbours change too: their triangles have turned
  const normals = new Map<string, [number, number, number]>();
  for (const primitive of primitives) {
    const position = primitive.getAttribute('POSITION');
    const order = primitive.getIndices();
    if (!position || !order) continue;
    for (let first = 0; first < order.getCount(); first += 3) {
      const corners = [0, 1, 2].map((corner) =>
        position.getElement(order.getScalar(first + corner), []),
      );
      const keys = corners.map(([x = 0, , z = 0]) => keyOf(x, z));
      const [a = [], b = [], c = []] = corners;
      const [ux = 0, uy = 0, uz = 0] = b.map((value, axis) => value - (a[axis] ?? 0));
      const [vx = 0, vy = 0, vz = 0] = c.map((value, axis) => value - (a[axis] ?? 0));
      const normal = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx] as const;
      const isNear = keys.some((key) => touched.has(key));
      if (!isNear) continue;
      for (const key of keys) {
        const sum = normals.get(key) ?? [0, 0, 0];
        normals.set(key, [sum[0] + normal[0], sum[1] + normal[1], sum[2] + normal[2]]);
      }
    }
  }
  for (const primitive of primitives) {
    const position = primitive.getAttribute('POSITION');
    const normal = primitive.getAttribute('NORMAL');
    if (!position || !normal) continue;
    for (let index = 0; index < position.getCount(); index++) {
      const [x = 0, , z = 0] = position.getElement(index, []);
      const key = keyOf(x, z);
      const sum = touched.has(key) ? normals.get(key) : undefined;
      if (!sum) continue;
      const length = Math.hypot(...sum) || 1;
      normal.setElement(index, [sum[0] / length, sum[1] / length, sum[2] / length]);
    }
  }
  return touched.size;
}

/**
 * What lies on the ground, as a track, goes up and down with it where a digger has been. Not where
 * a river has: that is what bridges are for. And where the ground has gone up a lot there is a cliff now, and the edge
 * of the road stays at its foot.
 */
export function layOnGround(primitive: Primitive, before: Ground): number {
  const position = primitive.getAttribute('POSITION');
  let moved = 0;
  for (let index = 0; index < (position?.getCount() ?? 0); index++) {
    const [x = 0, y = 0, z = 0] = position?.getElement(index, []) ?? [];
    const old = before.at(x, z);
    if (old === null || y - old > 0.3) continue;
    const now = worked(x, old, z);
    if (Math.abs(now - old) < 0.02 || now - old > 0.6) continue;
    position?.setElement(index, [x, now + Math.max(0.02, y - old), z]);
    moved++;
  }
  return moved;
}
