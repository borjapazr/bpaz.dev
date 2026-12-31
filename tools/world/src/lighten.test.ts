import { MeshoptSimplifier } from 'meshoptimizer';
import { beforeAll, describe, expect, it } from 'vitest';

import { type Faces, lighterOf, loosePartsOf, type Rules } from './lighten.ts';
import type { Vector } from './plan/vector.ts';

const rules: Rules = { metres: 0.045, smallest: 0.09 };
beforeAll(() => MeshoptSimplifier.ready);

/** Squares of so many pieces on each side, each one from a corner along two directions. */
function squares(
  sides: readonly (readonly [corner: Vector, along: Vector, aside: Vector])[],
  pieces = 1,
): Faces {
  const [points, order]: [number[], number[]] = [[], []];
  for (const [corner, along, aside] of sides) {
    const first = points.length / 3;
    for (let row = 0; row <= pieces; row++)
      for (let column = 0; column <= pieces; column++)
        for (const axis of [0, 1, 2] as const)
          points.push(
            corner[axis] + (along[axis] * column) / pieces + (aside[axis] * row) / pieces,
          );
    for (let row = 0; row < pieces; row++)
      for (let column = 0; column < pieces; column++) {
        const a = first + row * (pieces + 1) + column;
        const [b, c, d] = [a + 1, a + pieces + 2, a + pieces + 1];
        order.push(a, b, c, a, c, d);
      }
  }
  return { points: new Float32Array(points), order: new Uint32Array(order) };
}
/** A closed box, from its middle. Every side looks out. */
function boxOf([x, y, z]: Vector, [wide, tall, deep]: Vector, pieces = 1): Faces {
  const [a, b, c] = [x - wide / 2, y - tall / 2, z - deep / 2];
  return squares(
    [
      [
        [a, b + tall, c + deep],
        [wide, 0, 0],
        [0, 0, -deep],
      ],
      [
        [a, b, c],
        [wide, 0, 0],
        [0, 0, deep],
      ],
      [
        [a, b, c + deep],
        [wide, 0, 0],
        [0, tall, 0],
      ],
      [
        [a + wide, b, c],
        [-wide, 0, 0],
        [0, tall, 0],
      ],
      [
        [a + wide, b, c + deep],
        [0, 0, -deep],
        [0, tall, 0],
      ],
      [
        [a, b, c],
        [0, 0, deep],
        [0, tall, 0],
      ],
    ],
    pieces,
  );
}
const together = (...all: readonly Faces[]): Faces => {
  const [points, order]: [number[], number[]] = [[], []];
  for (const one of all) {
    const first = points.length / 3;
    points.push(...one.points);
    order.push(...[...one.order].map((index) => index + first));
  }
  return { points: new Float32Array(points), order: new Uint32Array(order) };
};

describe('the things of a town, from afar', () => {
  it('are each one on its own, also when a side does not know the next one', () => {
    const one = boxOf([0, 1, 0], [1, 2, 1]);
    const other = boxOf([3, 1, 0], [1, 2, 1]);
    // Each side of these boxes has its own four corners: what joins them is where they are
    const parts = loosePartsOf(together(one, other));
    expect(parts.map((part) => part.length)).toEqual([one.order.length, other.order.length]);
  });

  it('a sign with its frame is a card of its size', () => {
    const [wide, tall] = [1.2, 0.4];
    const sign = together(
      boxOf([0, 3, 0], [wide, tall, 0.04], 2),
      boxOf([0, 3 + tall / 2, 0], [wide, 0.05, 0.06], 2),
      boxOf([0, 3 - tall / 2, 0], [wide, 0.05, 0.06], 2),
    );
    const lighter = lighterOf(sign.points, sign.order, rules);
    if (lighter?.kind !== 'other') throw new Error('It should be a card');
    expect(lighter.sides).toHaveLength(1);
    const [card] = lighter.sides;
    const across = card?.corners.map(([x]) => x) ?? [];
    expect(Math.max(...across) - Math.min(...across)).toBeCloseTo(wide);
    expect(Math.abs(card?.looks[2] ?? 0)).toBeCloseTo(1);
  });

  it('a chimney is a box with no floor, and a rail two cards that cross', () => {
    const chimney = boxOf([2, 5, 1], [0.5, 1.1, 0.5], 4);
    const box = lighterOf(chimney.points, chimney.order, rules);
    if (box?.kind !== 'other') throw new Error('It should be a box');
    expect(box.sides).toHaveLength(5);
    expect(box.sides.every(({ looks }) => looks[1] >= 0)).toBe(true);
    const rail = boxOf([0, 1, 0], [3, 0.11, 0.11], 3);
    const bar = lighterOf(rail.points, rail.order, rules);
    if (bar?.kind !== 'other') throw new Error('It should be two cards');
    expect(bar.sides).toHaveLength(2);
  });

  it('a letter keeps its corners: without them it is not a letter', () => {
    // An L, as tall as the ones of a company
    const letter = together(
      boxOf([0.1, 1, 0], [0.2, 2, 0.1], 2),
      boxOf([0.6, 0.1, 0], [0.8, 0.2, 0.1], 2),
    );
    const lighter = lighterOf(letter.points, letter.order, rules);
    if (lighter?.kind !== 'own') throw new Error('Nothing can be put in its place');
    const kept = [...new Set(lighter.order)].map((index) => [
      letter.points[index * 3] ?? 0,
      letter.points[index * 3 + 1] ?? 0,
    ]);
    for (const [x, y] of [
      [0, 2],
      [0.2, 2],
      [0, 0],
      [1, 0],
      [1, 0.2],
    ] as const) {
      const away = Math.min(...kept.map(([a = 0, b = 0]) => Math.hypot(a - x, b - y)));
      expect(away, `the corner at ${x}, ${y}`).toBeLessThan(rules.metres * 2);
    }
  });

  it('what is of several colours is told by them, and nothing is put in its place', () => {
    const { points, order } = boxOf([0, 3, 0], [0.4, 0.03, 0.3], 3);
    expect(lighterOf(points, order, rules, false)?.kind).toBe('own');
  });

  it('what is smaller than what is seen goes away', () => {
    const { points, order } = boxOf([0, 1, 0], [0.05, 0.06, 0.05]);
    expect(lighterOf(points, order, rules)).toBeNull();
  });
});
