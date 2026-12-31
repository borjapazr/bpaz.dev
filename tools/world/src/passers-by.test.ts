import { readFileSync } from 'node:fs';
import path from 'node:path';

import { beforeAll, describe, expect, it } from 'vitest';
import { array, number, object } from 'zod';

import { borjaPlace } from '../../../apps/web/src/world/domain/life/brothers.ts';
import { gathering } from '../../../apps/web/src/world/domain/life/gathering.ts';
import { herd } from '../../../apps/web/src/world/domain/life/herd.ts';
import { milkerPlace } from '../../../apps/web/src/world/domain/life/milker.ts';
import { marsPlace } from '../../../apps/web/src/world/domain/life/neighbours.ts';
import { weldsFrom } from '../../../apps/web/src/world/domain/life/shed.ts';
import { perch } from '../../../apps/web/src/world/domain/life/two-magpies.ts';
import { root } from './plan/lens.ts';
import { readMap } from './plan/read-map.ts';
import type { Vector } from './plan/vector.ts';

/** `public/world/routes.json`, in centimetres. */
const { people } = object({ people: array(object({ points: array(number()) })) }).parse(
  JSON.parse(readFileSync(path.join(root, 'apps/web/public/world/routes.json'), 'utf8')),
);

type Face = readonly [Vector, Vector, Vector];
/** How high a face is at a spot. Null where it is not under it. */
function heightOf([a, b, c]: Face, x: number, z: number): number | null {
  const area = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2]);
  if (Math.abs(area) < 1e-6) return null;
  const v = ((x - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (z - a[2])) / area;
  const w = ((b[0] - a[0]) * (z - a[2]) - (x - a[0]) * (b[2] - a[2])) / area;
  if (v < 0 || w < 0 || v + w > 1) return null;
  return a[1] + (b[1] - a[1]) * v + (c[1] - a[1]) * w;
}

/** Four steps between each two points of a way. */
const stepsOf = (points: readonly number[]): Vector[] => {
  const corners = Array.from({ length: points.length / 3 }, (_, index): Vector => {
    const [x = 0, y = 0, z = 0] = points.slice(index * 3, index * 3 + 3);
    return [x / 100, y / 100, z / 100];
  });
  return corners.flatMap((from, index) => {
    const to = corners[(index + 1) % corners.length] ?? from;
    return [0, 0.25, 0.5, 0.75].map((part): Vector => [
      from[0] + (to[0] - from[0]) * part,
      from[1] + (to[1] - from[1]) * part,
      from[2] + (to[2] - from[2]) * part,
    ]);
  });
};

const squareOf = (x: number, z: number) => `${Math.floor(x)} ${Math.floor(z)}`;

/** Who does not walk, and where their feet are. */
const still: readonly (readonly [who: string, place: Vector])[] = [
  ['the magpie of the lighthouse', [perch.x, perch.y, perch.z]],
  ['Borja', [borjaPlace.x, borjaPlace.y, borjaPlace.z]],
  ['who milks', [milkerPlace.x, milkerPlace.y, milkerPlace.z]],
  ['who welds', [weldsFrom.x, weldsFrom.y, weldsFrom.z]],
  ['Mr. Mars', [marsPlace.x, marsPlace.y, marsPlace.z]],
  ...herd.map(({ x, y, z }, index): [string, Vector] => [`the cow ${index}`, [x, y, z]]),
  ...gathering.map(([company, kind, doing, x, y, z]): [string, Vector] => [
    `who ${doing}, ${kind}, of the ${company}`,
    [x, y, z],
  ]),
];

describe('who is on the map', () => {
  /** The faces over each square metre. Only of where somebody is: the map has a million and a half. */
  const over = new Map<string, Face[]>();

  beforeAll(async () => {
    const everywhere = [
      ...people.flatMap(({ points }) => stepsOf(points)),
      ...still.map(([, place]) => place),
    ];
    for (const [x, , z] of everywhere) over.set(squareOf(x, z), []);
    for (const { points, triangles } of await readMap())
      for (const [one, two, three] of triangles) {
        const [a, b, c] = [points[one], points[two], points[three]];
        if (!a || !b || !c) continue;
        for (let x = Math.floor(Math.min(a[0], b[0], c[0])); x <= Math.max(a[0], b[0], c[0]); x++)
          for (let z = Math.floor(Math.min(a[2], b[2], c[2])); z <= Math.max(a[2], b[2], c[2]); z++)
            over.get(`${x} ${z}`)?.push([a, b, c]);
      }
  }, 60_000);

  // They came up out of the rock: the way back of the promenade went a metre outside of its wall
  it.each(people.map(({ points }, index) => ({ who: index, points })))(
    'keeps the feet of number $who on the ground, with nothing in the way',
    ({ points }) => {
      const wrong = stepsOf(points).filter(([x, y, z]) => {
        const heights = (over.get(squareOf(x, z)) ?? [])
          .map((face) => heightOf(face, x, z))
          // A branch, a lamp or a roof are over their heads
          .filter((height) => height !== null && height < y + 1);
        return Math.abs(Math.max(...heights.map((height) => height ?? 0), 0) - y) > 0.12;
      });
      expect(wrong).toEqual([]);
    },
  );

  // The magpie waited seventy centimetres over the grass, next to a milestone that was made for her
  it('stands on something, and not on the air', () => {
    const floating = still.filter(([, [x, y, z]]) => {
      const under = (over.get(squareOf(x, z)) ?? [])
        .map((face) => heightOf(face, x, z) ?? -Infinity)
        // A knee is over a chair, and a hand over a table
        .filter((height) => height < y + 0.35);
      return y - Math.max(...under) > 0.12;
    });
    expect(floating).toEqual([]);
  });
});
