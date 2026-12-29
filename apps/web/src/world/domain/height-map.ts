import type { Point3 } from './camera.ts';

export interface Area {
  readonly west: number;
  readonly east: number;
  readonly north: number;
  readonly south: number;
}

/** How high things are, seen from above. With it nobody has to ask a million triangles. */
export interface HeightMap {
  /** The top of what there is at a spot. The sea, 0, where there is nothing. */
  at(x: number, z: number): number;
  /** The same with no steps, for whatever falls on it. */
  smoothAt(x: number, z: number): number;
  /** Adds a triangle. The highest one wins. */
  cover(a: Point3, b: Point3, c: Point3): void;
  /** Adds something round, such as a tree: how wide it is, and its top. */
  stand(at: Point3, radius: number): void;
  /** The first thing that a look from somewhere finds on its way. */
  hit(from: Point3, way: Point3): Point3 | null;
  /** Only what is as wide as a person at least: houses and trees, and not lamps, poles or wires. */
  bulk(): (x: number, z: number) => number;
}

const highest = 44;
/** What is left of a number after its whole part. */
const share = (value: number) => value - Math.floor(value);

export function createHeightMap({ west, east, north, south }: Area, cell = 0.75): HeightMap {
  const columns = Math.ceil((east - west) / cell);
  const rows = Math.ceil((south - north) / cell);
  const tops = new Float32Array(columns * rows);
  const indexOf = (x: number, z: number) => {
    const i = Math.floor((x - west) / cell);
    const j = Math.floor((z - north) / cell);
    return i < 0 || j < 0 || i >= columns || j >= rows ? -1 : j * columns + i;
  };
  const raise = (x: number, y: number, z: number) => {
    const index = indexOf(x, z);
    if (index >= 0 && y > (tops[index] ?? 0)) tops[index] = y;
  };
  const at = (x: number, z: number) => tops[indexOf(x, z)] ?? 0;

  return {
    at,
    smoothAt(x, z) {
      const half = cell / 2;
      const u = share((x - half - west) / cell);
      const v = share((z - half - north) / cell);
      const before = at(x - half, z - half) * (1 - u) + at(x + half, z - half) * u;
      const after = at(x - half, z + half) * (1 - u) + at(x + half, z + half) * u;
      return before * (1 - v) + after * v;
    },
    cover(a, b, c) {
      raise(a.x, a.y, a.z);
      raise(b.x, b.y, b.z);
      raise(c.x, c.y, c.z);
      const area = (b.x - a.x) * (c.z - a.z) - (c.x - a.x) * (b.z - a.z);
      // The ones that stand up have no surface from above
      if (Math.abs(area) < 1e-3) return;
      const from = {
        x: Math.max(west, Math.min(a.x, b.x, c.x)),
        z: Math.max(north, Math.min(a.z, b.z, c.z)),
      };
      const to = {
        x: Math.min(east, Math.max(a.x, b.x, c.x)),
        z: Math.min(south, Math.max(a.z, b.z, c.z)),
      };
      const step = cell / 2;
      for (let z = from.z; z <= to.z; z += step) {
        for (let x = from.x; x <= to.x; x += step) {
          const v = ((x - a.x) * (c.z - a.z) - (c.x - a.x) * (z - a.z)) / area;
          const w = ((b.x - a.x) * (z - a.z) - (x - a.x) * (b.z - a.z)) / area;
          if (v < 0 || w < 0 || v + w > 1) continue;
          raise(x, a.y + (b.y - a.y) * v + (c.y - a.y) * w, z);
        }
      }
    },
    stand({ x, y, z }, radius) {
      // Also the cells that it only touches: a small tree fits between the middles of four of them
      const reach = radius + cell / 2;
      const wide = Math.ceil(reach / cell);
      const [nearX, nearZ] = [Math.floor((x - west) / cell), Math.floor((z - north) / cell)];
      for (let down = nearZ - wide; down <= nearZ + wide; down++) {
        for (let across = nearX - wide; across <= nearX + wide; across++) {
          const [middleX, middleZ] = [west + (across + 0.5) * cell, north + (down + 0.5) * cell];
          if (Math.hypot(middleX - x, middleZ - z) <= reach) raise(middleX, y, middleZ);
        }
      }
    },
    bulk() {
      const cellOf = (i: number, j: number) =>
        i < 0 || j < 0 || i >= columns || j >= rows ? 0 : (tops[j * columns + i] ?? 0);
      // The lowest of each four, and then the highest of those: whatever fits in one of them is gone
      const lows = new Float32Array(columns * rows);
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < columns; i++) {
          lows[j * columns + i] = Math.min(
            cellOf(i, j),
            cellOf(i + 1, j),
            cellOf(i, j + 1),
            cellOf(i + 1, j + 1),
          );
        }
      }
      const lowOf = (i: number, j: number) => (i < 0 || j < 0 ? 0 : (lows[j * columns + i] ?? 0));
      return (x, z) => {
        const [i, j] = [Math.floor((x - west) / cell), Math.floor((z - north) / cell)];
        if (i < 0 || j < 0 || i >= columns || j >= rows) return 0;
        return Math.max(lowOf(i, j), lowOf(i - 1, j), lowOf(i, j - 1), lowOf(i - 1, j - 1));
      };
    },
    hit(from, way) {
      if (way.y >= 0 && from.y > highest) return null;
      // Nothing is higher than this, so the walk starts there
      let walked = from.y > highest ? (from.y - highest) / -way.y : 0;
      const step = cell * 0.6;
      const after = (metres: number) => ({
        x: from.x + way.x * metres,
        y: from.y + way.y * metres,
        z: from.z + way.z * metres,
      });
      for (let steps = 0; steps < 1400; steps++) {
        const point = after(walked);
        if (point.y <= at(point.x, point.z)) {
          // It is somewhere in the last step: half a metre is a lot for who looks from five
          let [over, under] = [Math.max(0, walked - step), walked];
          for (let halves = 0; halves < 5; halves++) {
            const middle = (over + under) / 2;
            const there = after(middle);
            if (there.y <= at(there.x, there.z)) under = middle;
            else over = middle;
          }
          return after(under);
        }
        if (point.y > highest && way.y >= 0) return null;
        walked += step;
      }
      return null;
    },
  };
}
