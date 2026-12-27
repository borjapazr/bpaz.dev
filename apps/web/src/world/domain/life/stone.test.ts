import { describe, expect, it } from 'vitest';

import type { Point3 } from '../camera.ts';
import { add, noTurn, rotate } from '../vector.ts';
import { cornersOf, createStone, type Pose, type Stone } from './stone.ts';

const block: Point3[] = [-2, 2].flatMap((x) =>
  [0, 4.9].flatMap((y) => [-0.6, 0.6].map((z) => ({ x, y, z }))),
);
const home: Pose = { at: { x: 10, y: 0, z: -5 }, turn: noTurn };
const flat = (_x: number, _z: number) => 0;
const hill = (x: number, z: number) => 0.12 * (x - 10) - 0.2 * (z + 5);
const north: Point3 = { x: 0, y: 0, z: -1 };

const stand = (heightAt = flat, at = home) =>
  createStone({ width: 4, height: 4.9, corners: cornersOf(block) }, at, heightAt);
const pushFrom = (stone: Stone, way = north) =>
  stone.push(add(stone.pose.at, { x: 0, y: 4, z: 0.6 }), way);

/** What it does meanwhile, frame by frame. */
function watch(stone: Stone, seconds: number, frame = 1 / 60, look: () => void = () => {}): void {
  for (let time = 0; time < seconds; time += frame) {
    stone.move(frame);
    look();
  }
}
/** 1 when it stands and 0 when it lies on the ground. */
const upright = ({ pose }: Stone) => rotate(pose.turn, { x: 0, y: 1, z: 0 }).y;

describe('a stone of the name', () => {
  it('stands still until somebody pushes it', () => {
    const stone = stand();
    watch(stone, 3);
    expect(stone.isMoving).toBe(false);
    expect(stone.pose).toEqual(home);
  });

  it('falls to the side towards which it is pushed', () => {
    const stone = stand();
    pushFrom(stone);
    watch(stone, 2.5);
    expect(upright(stone)).toBeLessThan(0.2);
    expect(rotate(stone.pose.turn, { x: 0, y: 1, z: 0 }).z).toBeLessThan(-0.9);
  });

  it('never goes through the ground', () => {
    const stone = stand(hill, { at: { ...home.at, y: hill(10, -5) }, turn: noTurn });
    let deepest = 0;
    pushFrom(stone);
    watch(stone, 6, 1 / 60, () => {
      for (const corner of block) {
        const { x, y, z } = add(stone.pose.at, rotate(stone.pose.turn, corner));
        deepest = Math.max(deepest, hill(x, z) - y);
      }
    });
    // As deep as its foot already was, and not more than a hand when it hits hard
    expect(deepest).toBeLessThan(0.45);
  });

  it('stands up again exactly where it was', () => {
    const stone = stand();
    pushFrom(stone);
    watch(stone, 20);
    expect(stone.state).toBe('standing');
    expect(stone.isMoving).toBe(false);
    expect(stone.pose).toEqual(home);
  });

  it('cannot be pushed while it stands up', () => {
    const stone = stand();
    pushFrom(stone);
    while (stone.state !== 'rising') stone.move(1 / 60);
    expect(pushFrom(stone)).toBe(false);
  });

  it('falls also on a slow machine', () => {
    const stone = stand();
    pushFrom(stone);
    watch(stone, 3, 0.2);
    expect(upright(stone)).toBeLessThan(0.2);
  });

  it('says how hard it hits the ground, to raise dust', () => {
    const stone = stand();
    let hardest = 0;
    pushFrom(stone);
    for (let time = 0; time < 2; time += 1 / 60) hardest = Math.max(hardest, stone.move(1 / 60));
    expect(hardest).toBeGreaterThan(2.4);
  });

  it('trembles when another one falls near it, and settles', () => {
    const stone = stand();
    stone.tremble(0.3);
    stone.move(1 / 60);
    expect(stone.isMoving).toBe(true);
    expect(upright(stone)).toBeGreaterThan(0.99);
    watch(stone, 8);
    expect(stone.isMoving).toBe(false);
    expect(stone.pose).toEqual(home);
  });
});

describe('the corners of a stone', () => {
  it('are the ones that stick out, once each', () => {
    const inside = { x: 0.2, y: 2, z: 0.1 };
    const corners = cornersOf([...block, inside]);
    expect(corners).toHaveLength(8);
    expect(corners).not.toContain(inside);
  });
});
