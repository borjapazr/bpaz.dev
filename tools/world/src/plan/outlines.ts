import { type DepthCanvas, fine, height, left, nothing, width } from './canvas.ts';
import { round } from './hand.ts';
import type { OnSheet } from './vector.ts';

/** The line between two neighbours of the canvas, if somebody would draw it. */
export type LineBetween<Kind> = (
  one: number,
  other: number,
  oneDeep: number,
  otherDeep: number,
) => Kind | null;

export interface Outline<Kind> {
  readonly kind: Kind;
  readonly points: readonly OnSheet[];
}

/** Corners of the canvas in a row: one more than points. */
const across = width + 1;
const pointOf = (corner: number): OnSheet => [
  (corner % across) / fine + left,
  Math.floor(corner / across) / fine,
];

type Side = readonly [from: number, to: number];

/**
 * Goes round what has no edges, as a crown or a rock: its line is where it ends and what is behind begins. It looks at
 * each pair of neighbours of the canvas, and joins the sides that have a line on them.
 */
export function traceOutlines<Kind>(
  { things, nearest }: DepthCanvas,
  lineBetween: LineBetween<Kind>,
): Outline<Kind>[] {
  const sides = new Map<Kind, Side[]>();
  const deepAt = (index: number): number => {
    const near = nearest[index] ?? 0;
    return near > 0 ? 1 / near : Infinity;
  };
  const look = (index: number, other: number, side: Side): void => {
    const [one, two] = [things[index] ?? nothing, things[other] ?? nothing];
    const kind = lineBetween(one, two, deepAt(index), deepAt(other));
    if (kind === null) return;
    const known = sides.get(kind);
    if (known) known.push(side);
    else sides.set(kind, [side]);
  };
  for (let row = 0; row < height; row++)
    for (let column = 0; column < width; column++) {
      const index = row * width + column;
      const corner = row * across + column;
      if (column + 1 < width) look(index, index + 1, [corner + 1, corner + 1 + across]);
      if (row + 1 < height) look(index, index + width, [corner + across, corner + across + 1]);
    }
  return [...sides].flatMap(([kind, own]) =>
    chain(own).map((corners) => ({ kind, points: round(corners.map(pointOf), 3) })),
  );
}

/** Joins the sides that touch each other, until there is a fork or an end. */
function chain(sides: readonly Side[]): number[][] {
  const at = new Map<number, number[]>();
  for (const [index, side] of sides.entries())
    for (const corner of side) {
      const known = at.get(corner);
      if (known) known.push(index);
      else at.set(corner, [index]);
    }
  const used = new Uint8Array(sides.length);
  const walk = (start: number): number[] => {
    const corners = [start];
    let corner = start;
    for (;;) {
      const next = at.get(corner)?.find((index) => !used[index]);
      const side = next === undefined ? undefined : sides[next];
      if (next === undefined || !side) return corners;
      used[next] = 1;
      corner = side[0] === corner ? side[1] : side[0];
      corners.push(corner);
    }
  };
  // First from the ends and the forks, so that no line begins in its middle
  const ends = [...at].filter(([, own]) => own.length !== 2).map(([corner]) => corner);
  const chains: number[][] = [];
  for (const start of [...ends, ...at.keys()])
    for (let line = walk(start); line.length > 1; line = walk(start)) chains.push(line);
  return chains;
}
