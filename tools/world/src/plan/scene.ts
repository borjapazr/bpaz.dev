import { type Corner, createDepthCanvas, type DepthCanvas, nothing } from './canvas.ts';
import { readFloating } from './floating.ts';
import { seenAt } from './lens.ts';
import { readMap, type Thing } from './read-map.ts';
import type { Vector } from './vector.ts';

/** What something is for whoever draws it: a crown is not drawn as a wall. */
export type Matter =
  | 'sky'
  | 'sea'
  | 'river'
  | 'ground'
  | 'beyond'
  | 'road'
  | 'leaf'
  | 'rock'
  /** Stones one over another. Each one is a box, and together they are a wall. */
  | 'masonry'
  /** Whatever has edges: houses, bridges, boats, signs. */
  | 'work';

export interface Scene {
  readonly things: readonly Thing[];
  /** What is in front at each point. What it says there is the number of a thing, or the sea. */
  readonly canvas: DepthCanvas;
  readonly matterOf: (index: number) => Matter;
  readonly isBoat: (thing: Thing) => boolean;
}

/** Bushes, tufts and crowns are always one of these shapes, copied many times. */
const leaves = new Set([16, 20, 64, 80, 112]);
/** The houses of the countryside and their poles came in the same file as the trees. */
const housesAmongTrees = { from: 70, to: 79 } as const;

function matterFor({ piece, material, triangles, mesh }: Thing, copies: number): Matter {
  if (piece === 'ground' || piece === 'beyond') return piece;
  if (piece === 'rivers') return 'river';
  if (material === 'asphalt') return 'road';
  if (material === 'rock') return 'rock';
  if (piece === 'nature') {
    return mesh >= housesAmongTrees.from && mesh <= housesAmongTrees.to ? 'work' : 'leaf';
  }
  if (copies > 1 && leaves.has(triangles.length)) return 'leaf';
  return copies > 1000 ? 'masonry' : 'work';
}

const cornerAt = (point: Vector): Corner => {
  const { at, deep } = seenAt(point);
  return [at[0], at[1], deep > 1 ? 1 / deep : -1];
};

/** The water, in squares: one that went behind who looks could not be painted. */
const water = { from: -500, to: 500, side: 10 } as const;

const nameOf = ({ piece, mesh }: Thing): string => `${piece} ${mesh}`;

export async function readScene(): Promise<Scene> {
  const [still, { buoys, boats }] = await Promise.all([readMap(), readFloating()]);
  const things = [...still, ...buoys, ...boats];
  const copies = new Map<string, number>();
  for (const thing of things) copies.set(nameOf(thing), (copies.get(nameOf(thing)) ?? 0) + 1);
  const matters = things.map((thing) => matterFor(thing, copies.get(nameOf(thing)) ?? 1));
  const sea = things.length;

  const canvas = createDepthCanvas();
  const paint = (corners: readonly (Corner | undefined)[], index: number): void => {
    const [a, b, c] = corners;
    if (a && b && c && a[2] > 0 && b[2] > 0 && c[2] > 0) canvas.paint([a, b, c], index);
  };
  for (const [index, { points, triangles }] of things.entries()) {
    const placed = points.map(cornerAt);
    for (const corners of triangles)
      paint(
        corners.map((corner) => placed[corner]),
        index,
      );
  }
  const { from, to, side } = water;
  for (let x = from; x < to; x += side)
    for (let z = from; z < to; z += side) {
      const [a, b] = [cornerAt([x, 0, z]), cornerAt([x + side, 0, z + side])];
      paint([a, cornerAt([x + side, 0, z]), b], sea);
      paint([a, b, cornerAt([x, 0, z + side])], sea);
    }

  const ofBoats = new Set(boats);
  return {
    things,
    canvas,
    matterOf: (index) =>
      index === nothing ? 'sky' : index === sea ? 'sea' : (matters[index] ?? 'sky'),
    isBoat: (thing) => ofBoats.has(thing),
  };
}
