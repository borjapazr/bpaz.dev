import { describe, expect, it } from 'vitest';

import {
  between,
  join,
  likeness,
  noTurn,
  reachBall,
  reachBox,
  rotate,
  turnAround,
  undo,
} from './vector.ts';

const up = { x: 0, y: 1, z: 0 };
const east = { x: 1, y: 0, z: 0 };
const quarter = turnAround(up, Math.PI / 2);

describe('turns', () => {
  it('take a point round an axis', () => {
    const { x, y, z } = rotate(quarter, east);
    expect([x, y, z].map((value) => Math.round(value * 1000) / 1000 + 0)).toEqual([0, 0, -1]);
  });

  it('are undone by their opposite', () => {
    expect(likeness(join(quarter, undo(quarter)), noTurn)).toBeCloseTo(1);
  });

  it('add up', () => {
    expect(likeness(join(quarter, quarter), turnAround(up, Math.PI))).toBeCloseTo(1);
  });

  it('go from one to another by the shortest way', () => {
    const half = between(noTurn, quarter, 0.5);
    expect(likeness(half, turnAround(up, Math.PI / 4))).toBeCloseTo(1);
    const { x, y, z, w } = quarter;
    const same = between(noTurn, { x: -x, y: -y, z: -z, w: -w }, 0.5);
    expect(likeness(same, half)).toBeCloseTo(1);
  });
});

describe('a look', () => {
  const box = { from: { x: -1, y: 0, z: -1 }, to: { x: 1, y: 2, z: 1 } };
  const south = { x: 0, y: 0, z: 1 };

  it('finds the box that is in front of it', () => {
    expect(reachBox({ x: 0, y: 1, z: 5 }, { x: 0, y: 0, z: -1 }, box)).toBe(4);
  });

  it('does not find the one at its side, nor the one behind', () => {
    expect(reachBox({ x: 3, y: 1, z: 5 }, { x: 0, y: 0, z: -1 }, box)).toBeNull();
    expect(reachBox({ x: 0, y: 1, z: 5 }, south, box)).toBeNull();
  });

  it('finds a ball, and passes by its side', () => {
    const north = { x: 0, y: 0, z: -1 };
    const centre = { x: 0, y: 1, z: 0 };
    expect(reachBall({ x: 0, y: 1, z: 5 }, north, centre, 2)).toBe(3);
    expect(reachBall({ x: 2.1, y: 1, z: 5 }, north, centre, 2)).toBeNull();
    expect(reachBall({ x: 0, y: 1, z: 5 }, south, centre, 2)).toBeNull();
  });

  it('is already there when it starts inside', () => {
    expect(reachBox({ x: 0, y: 1, z: 0 }, south, box)).toBe(0);
  });
});
