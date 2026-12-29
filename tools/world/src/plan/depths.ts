import type { DepthCanvas } from './canvas.ts';
import { joinStretches, seenOf, type Stretch } from './edges.ts';
import type { Thing } from './read-map.ts';
import type { OnSheet, Vector } from './vector.ts';

/** The sea that the plan sees, in metres, with a point for each one. */
const area = { west: -420, north: -420, wide: 640, deep: 640 } as const;
/** How far from the land each line goes. The farther, the more apart. */
const lines = [2.6, 5.4, 8.8, 13, 18.5, 26, 36, 49, 66, 88, 116, 152, 198] as const;

const index = (x: number, z: number) => z * area.wide + x;

/** Whether each point has land over the water. */
function landOf(grounds: readonly Thing[]): Uint8Array {
  const land = new Uint8Array(area.wide * area.deep);
  for (const { points, triangles } of grounds)
    for (const corners of triangles) {
      const [a, b, c] = corners.map((corner) => points[corner]);
      if (!a || !b || !c || Math.max(a[1], b[1], c[1]) <= 0) continue;
      const area2 = (b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0]);
      if (area2 === 0) continue;
      const [west, east] = [
        Math.min(a[0], b[0], c[0]) - area.west,
        Math.max(a[0], b[0], c[0]) - area.west,
      ];
      const [north, south] = [
        Math.min(a[2], b[2], c[2]) - area.north,
        Math.max(a[2], b[2], c[2]) - area.north,
      ];
      for (
        let z = Math.max(0, Math.floor(north));
        z <= Math.min(area.deep - 1, Math.ceil(south));
        z++
      )
        for (
          let x = Math.max(0, Math.floor(west));
          x <= Math.min(area.wide - 1, Math.ceil(east));
          x++
        ) {
          const [px, pz] = [x + area.west - a[0], z + area.north - a[2]];
          const v = (px * (c[2] - a[2]) - pz * (c[0] - a[0])) / area2;
          const w = ((b[0] - a[0]) * pz - (b[2] - a[2]) * px) / area2;
          if (v < 0 || w < 0 || v + w > 1) continue;
          if (a[1] + (b[1] - a[1]) * v + (c[1] - a[1]) * w > 0) land[index(x, z)] = 1;
        }
    }
  return land;
}

/** How far the land is, going twice over the map: from one corner, and back from the other. */
function awayFrom(land: Uint8Array): Float32Array {
  const away = Float32Array.from(land, (is) => (is ? 0 : 1e6));
  const look = (x: number, z: number, near: readonly (readonly [number, number, number])[]) => {
    for (const [dx, dz, far] of near) {
      const [nx, nz] = [x + dx, z + dz];
      if (nx < 0 || nz < 0 || nx >= area.wide || nz >= area.deep) continue;
      away[index(x, z)] = Math.min(away[index(x, z)] ?? 0, (away[index(nx, nz)] ?? 0) + far);
    }
  };
  const one = [
    [-1, 0, 1],
    [0, -1, 1],
    [-1, -1, Math.SQRT2],
    [1, -1, Math.SQRT2],
    [-2, -1, Math.sqrt(5)],
    [-1, -2, Math.sqrt(5)],
    [1, -2, Math.sqrt(5)],
    [2, -1, Math.sqrt(5)],
  ] as const;
  const other = one.map(([x, z, far]) => [-x, -z, far] as const);
  for (let z = 0; z < area.deep; z++) for (let x = 0; x < area.wide; x++) look(x, z, one);
  for (let z = area.deep - 1; z >= 0; z--)
    for (let x = area.wide - 1; x >= 0; x--) look(x, z, other);
  return away;
}

/** Far away what a coast does is hardly noticed. Three times the mean of what is around is as good as a bell. */
function soften(field: Float32Array, reach: number): Float32Array {
  let from = field;
  for (let turn = 0; turn < 3; turn++)
    for (const isAcross of [true, false]) {
      const to = new Float32Array(from.length);
      const [rows, columns] = isAcross ? [area.deep, area.wide] : [area.wide, area.deep];
      const at = (row: number, column: number) =>
        isAcross ? index(column, row) : index(row, column);
      for (let row = 0; row < rows; row++) {
        let sum = 0;
        const get = (column: number) =>
          from[at(row, Math.min(columns - 1, Math.max(0, column)))] ?? 0;
        for (let column = -reach; column <= reach; column++) sum += get(column);
        for (let column = 0; column < columns; column++) {
          to[at(row, column)] = sum / (reach * 2 + 1);
          sum += get(column + reach + 1) - get(column - reach);
        }
      }
      from = to;
    }
  return from;
}

/** The lines of depth: each one goes round the coast, farther and softer than the one before. */
export function drawDepths(grounds: readonly Thing[], canvas: DepthCanvas): OnSheet[][] {
  const away = awayFrom(landOf(grounds));
  return lines.flatMap((level) => {
    const field = soften(away, Math.round(1 + level * 0.12));
    const stretches: Stretch[] = [];
    for (let z = 0; z < area.deep - 1; z++)
      for (let x = 0; x < area.wide - 1; x++) {
        const corners = [
          [x, z],
          [x + 1, z],
          [x + 1, z + 1],
          [x, z + 1],
        ] as const;
        const cut = corners.flatMap(([fromX, fromZ], side): Vector[] => {
          const [toX, toZ] = corners[(side + 1) % 4] ?? [fromX, fromZ];
          const [a, b] = [
            (field[index(fromX, fromZ)] ?? 0) - level,
            (field[index(toX, toZ)] ?? 0) - level,
          ];
          if (a * b >= 0) return [];
          const amount = a / (a - b);
          return [
            [
              fromX + (toX - fromX) * amount + area.west,
              0.02,
              fromZ + (toZ - fromZ) * amount + area.north,
            ],
          ];
        });
        const [first, second] = cut;
        if (first && second) stretches.push(...seenOf(first, second, canvas));
      }
    return joinStretches(stretches);
  });
}
