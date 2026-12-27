import { expect, test } from 'vitest';

import { speedsOf } from './keep-distance.ts';

const east = { z: 0, turn: 0 };

test('a car brakes behind another one, and the first goes on', () => {
  const [behind, first] = speedsOf([
    { x: 0, ...east },
    { x: 1.4, ...east },
  ]);
  expect(behind).toBeGreaterThan(0);
  expect(behind).toBeLessThan(0.5);
  expect(first).toBe(1);
  expect(
    speedsOf([
      { x: 0, ...east },
      { x: 0.9, ...east },
    ])[0],
  ).toBe(0);
});

test('who comes the other way, or goes by another lane, is not in the way', () => {
  expect(
    speedsOf([
      { x: 0, ...east },
      { x: 1.3, z: 0, turn: Math.PI },
    ]),
  ).toEqual([1, 1]);
  expect(
    speedsOf([
      { x: 0, ...east },
      { x: 1.3, z: 0.8, turn: 0 },
    ]),
  ).toEqual([1, 1]);
});

test('nobody drives over somebody who is on the road', () => {
  const car = { x: 0, ...east };
  expect(speedsOf([car], [{ x: 0.7, z: 0.2 }])).toEqual([0]);
  expect(speedsOf([car], [{ x: 1.4, z: 0 }])[0]).toBeLessThan(0.6);
  // On the pavement, or behind, they are not in the way
  expect(speedsOf([car], [{ x: 0.7, z: 1.2 }])).toEqual([1]);
  expect(speedsOf([car], [{ x: -0.7, z: 0 }])).toEqual([1]);
});

test('two in the same place come apart: one waits', () => {
  const speeds = speedsOf([
    { x: 3, ...east },
    { x: 3.05, ...east },
  ]);
  expect(speeds.toSorted((a, b) => a - b)).toEqual([0, 1]);
});
