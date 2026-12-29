import type { EdgeLine } from './edges.ts';
import { seenAt } from './lens.ts';
import type { Thing } from './read-map.ts';
import { dot, far, type OnSheet, type Vector } from './vector.ts';

/**
 * A name on a wall that has to be read, and be where the picture under the light has it. It is drawn whole: the outline of
 * its letters and the edge of its board, with nothing of what is behind.
 */
interface Sign {
  readonly piece: Thing['piece'];
  /** The way it looks. */
  readonly front: Vector;
  /** How far it stands along that way, in metres. What is nearer to the wall is the wall. */
  readonly over: number;
  /** Where it is on the sheet. */
  readonly from: OnSheet;
  readonly to: OnSheet;
  /** The colour of the face of its letters, if their sides have another one. Round letters look everywhere. */
  readonly colour?: string;
  /** The corners of its board on the sheet, one after another. A wall behind it is not seen through it. */
  readonly board?: readonly OnSheet[];
}

/** Inditex and Plexus. The first one is on a white board over two floors: `art/pieces/inditex.py`. */
const signs: readonly Sign[] = [
  {
    piece: 'arteixo',
    front: [-0.882, 0, 0.4713],
    over: 7.6,
    from: [883, 331],
    to: [948, 356],
    board: [
      [884.4, 332.8],
      [946.6, 341.6],
      [946.8, 354.2],
      [884.7, 345.3],
    ],
  },
  {
    piece: 'santiago',
    front: [-0.2588, 0, 0.9659],
    over: 1.2,
    from: [1726, 333],
    to: [1792, 363],
    colour: '10,10,2,18,6',
  },
];

const boards = signs.flatMap(({ board }) => (board ? [board] : []));

const isIn = ([x, y]: OnSheet, { from, to }: Sign): boolean =>
  x > from[0] && x < to[0] && y > from[1] && y < to[1];

/** The sign that an edge belongs to, if it belongs to any. */
export const signOf = ({ piece }: Thing, { from, to }: EdgeLine): Sign | undefined =>
  signs.find(
    (sign) =>
      sign.piece === piece &&
      [from, to].every((end) => dot(end, sign.front) > sign.over && isIn(seenAt(end).at, sign)),
  );

/** A letter is the edge of its face. The thickness that it has would only make it hard to read. */
export function isOfItsFace({ faces }: EdgeLine, { front, colour }: Sign): boolean {
  if (colour === undefined) return faces.some(({ normal }) => dot(normal, front) > 0.96);
  return faces.filter((face) => face.colour === colour).length === 1;
}

/** Whether a point is inside of a board, whichever way its corners go round. */
function isBehind([x, y]: OnSheet, board: readonly OnSheet[]): boolean {
  const sides = board.map(([fromX, fromY], index) => {
    const [toX, toY] = board[(index + 1) % board.length] ?? [fromX, fromY];
    return Math.sign((toX - fromX) * (y - fromY) - (toY - fromY) * (x - fromX));
  });
  return sides.every((side) => side >= 0) || sides.every((side) => side <= 0);
}

const isHidden = (point: OnSheet) => boards.some((board) => isBehind(point, board));

/** The same line, with a point each half a unit of the sheet. */
const finely = (points: readonly OnSheet[]): OnSheet[] =>
  points.flatMap((point, index) => {
    const before = points[index - 1];
    if (!before) return [point];
    const steps = Math.max(1, Math.ceil(far(before, point) / 0.5));
    return Array.from({ length: steps }, (_, step): OnSheet => {
      const part = (step + 1) / steps;
      return [before[0] + (point[0] - before[0]) * part, before[1] + (point[1] - before[1]) * part];
    });
  });

/** What is left of a line that goes behind a board. One that touches none is left as it is. */
export function aroundSigns(points: readonly OnSheet[]): OnSheet[][] {
  const walk = finely(points);
  if (!walk.some(isHidden)) return [[...points]];
  const parts: OnSheet[][] = [[]];
  for (const point of walk) {
    if (isHidden(point)) parts.push([]);
    else parts.at(-1)?.push(point);
  }
  return parts.filter((part) => part.length > 1);
}
