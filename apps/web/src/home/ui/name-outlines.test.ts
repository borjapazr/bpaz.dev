import { describe, expect, it } from 'vitest';

import { firstName, lastName } from './name-outlines.ts';

type Point = readonly [x: number, y: number];
type Piece = readonly [from: Point, to: Point];

/** The curves as short straight pieces, which is all that is needed to see if two of them cross. */
function piecesOf(contour: string): Piece[] {
  if (/[^MLCZ\d\s.-]/.test(contour)) throw new Error(`Only M, L, C and Z: ${contour}`);
  const points: Point[] = [];
  for (const [, command, list] of contour.matchAll(/([MLC])([^MLCZ]*)/g)) {
    const values = (list ?? '').split(' ').map(Number);
    const at = (index: number): Point => [values[index] ?? 0, values[index + 1] ?? 0];
    const last = points.at(-1);
    if (command !== 'C' || !last) {
      points.push(at(0));
      continue;
    }
    const corners = [last, at(0), at(2), at(4)] as const;
    for (let step = 1; step <= 8; step++) {
      const t = step / 8;
      const weights = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3];
      const along = (axis: 0 | 1) =>
        corners.reduce((sum, corner, index) => sum + corner[axis] * (weights[index] ?? 0), 0);
      points.push([along(0), along(1)]);
    }
  }
  return points.map((point, index) => [point, points[(index + 1) % points.length] ?? point]);
}

const side = ([ax, ay]: Point, [bx, by]: Point, [px, py]: Point) =>
  Math.sign((bx - ax) * (py - ay) - (by - ay) * (px - ax));

const cross = ([a, b]: Piece, [c, d]: Piece) =>
  side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;

const word = (outlines: typeof firstName) => outlines.map(({ letter }) => letter).join('');

describe('the outlines of the name', () => {
  it.each([...firstName, ...lastName])('draws $letter with no line over another', (outline) => {
    const pieces = outline.contours.flatMap(piecesOf);
    const crossings = pieces.flatMap((one, index) =>
      pieces.slice(index + 1).filter((other) => cross(one, other)),
    );
    expect(crossings).toEqual([]);
  });

  it('spells the name', () => {
    expect(`${word(firstName)} ${word(lastName)}`).toBe('Borja Paz');
  });
});
