import { type EdgeKind, edgesOf, joinStretches, seenOf, type Stretch } from './edges.ts';
import { seenAt } from './lens.ts';
import type { Thing } from './read-map.ts';
import type { Scene } from './scene.ts';
import { isOfItsFace, signOf } from './signs.ts';
import { between, far, type OnSheet, type Vector } from './vector.ts';

export type WorkKind = EdgeKind | 'sign' | 'crack';

export interface WorkLine {
  readonly kind: WorkKind;
  readonly thing: Thing;
  readonly points: readonly OnSheet[];
}

/** The pavement of all the roads, which is one thing. */
const isRoad = ({ piece, material, triangles }: Thing): boolean =>
  piece === 'roads' && material === 'plain' && triangles.length > 1000;

/** The lines of what has edges, as the ones that see it from there. */
export function drawWorks({ things, canvas, matterOf }: Scene): WorkLine[] {
  const roads = things.findIndex(isRoad);
  /** A road is made of pieces, and the joint between two of them is not a line that anybody would draw. */
  const isJoint = (from: Vector, to: Vector): boolean => {
    const [a, b] = [seenAt(from).at, seenAt(to).at];
    const length = far(a, b);
    if (length < 0.5) return false;
    const [x, y] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const [aside, down] = [((a[1] - b[1]) / length) * 2.2, ((b[0] - a[0]) / length) * 2.2];
    return [canvas.thingAt(x + aside, y + down), canvas.thingAt(x - aside, y - down)].every(
      (index) => index === roads || matterOf(index) === 'road',
    );
  };

  return things.flatMap((thing, index): WorkLine[] => {
    // The cave is a rock, and so big that without its cracks it would be a hole in the plan
    const isCave = thing.piece === 'cave';
    if (matterOf(index) !== 'work' && !isCave) return [];
    const stretches = new Map<WorkKind, Stretch[]>();
    for (const edge of edgesOf(thing)) {
      const { from, to, kind } = edge;
      if (isCave && kind !== 'corner') continue;
      if (index === roads && isJoint(from, to)) continue;
      const sign = signOf(thing, edge);
      if (sign && !isOfItsFace(edge, sign)) continue;
      const own = isCave ? 'crack' : sign ? 'sign' : kind;
      // Nothing is in front of a sign, and a letter with a gap is another letter
      const seen: Stretch[] = sign ? [[seenAt(from).at, seenAt(to).at]] : seenOf(from, to, canvas);
      const known = stretches.get(own);
      if (known) known.push(...seen);
      else stretches.set(own, seen);
    }
    return [...stretches].flatMap(([kind, own]) =>
      joinStretches(own).map((points) => ({ kind, thing, points })),
    );
  });
}

/** The height of the ground each so many metres, as on any map. */
export function drawRelief({ things, canvas, matterOf }: Scene): OnSheet[][] {
  const apart = 2.5;
  const ground = things.find(({ piece }) => piece === 'ground');
  if (!ground) throw new Error('There is no ground');
  return Array.from({ length: 15 }, (_, index) => (index + 1) * apart).flatMap((level) => {
    const stretches = ground.triangles.flatMap((corners) => {
      const cut = corners.flatMap((corner, side): Vector[] => {
        const [from, to] = [
          ground.points[corner],
          ground.points[corners[(side + 1) % 3] ?? corner],
        ];
        if (!from || !to || (from[1] - level) * (to[1] - level) >= 0) return [];
        return [between(from, to, (level - from[1]) / (to[1] - from[1]))];
      });
      const [one, other] = cut;
      if (!one || !other) return [];
      return seenOf(one, other, canvas).filter(
        ([point]) => matterOf(canvas.thingAt(...point)) === 'ground',
      );
    });
    return joinStretches(stretches);
  });
}
