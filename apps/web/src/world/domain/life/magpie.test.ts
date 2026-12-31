import { describe, expect, it } from 'vitest';

import { idleAt, idleTakes, readyFrom, wingsAt, wingsUp } from './magpie.ts';

const frames = (seconds: number) =>
  Array.from({ length: Math.round(seconds * 60) }, (_, frame) => frame / 60);

describe('a magpie on her own (LIF-06)', () => {
  it('looks round and bends, and never so much that she would fall from her stone', () => {
    const poses = frames(idleTakes * 2).map(idleAt);
    expect(Math.max(...poses.map(({ bows }) => bows))).toBeGreaterThan(0.35);
    expect(Math.max(...poses.map(({ bows }) => Math.abs(bows)))).toBeLessThan(0.6);
    // No bird sees her own back
    expect(Math.max(...poses.map(({ yaw }) => Math.abs(yaw)))).toBeLessThan(1.2);
  });

  it('looks at one thing and then at another: her head is still most of the time', () => {
    const turns = frames(idleTakes).map((seconds) =>
      Math.abs(idleAt(seconds + 1 / 60).yaw - idleAt(seconds).yaw),
    );
    expect(turns.filter((turn) => turn < 0.0001).length / turns.length).toBeGreaterThan(0.8);
    expect(Math.max(...turns)).toBeGreaterThan(0.1);
  });

  it('begins again without anybody seeing where', () => {
    const [last, first] = [idleAt(idleTakes - 0.001), idleAt(idleTakes + 0.001)];
    expect(Math.abs(last.yaw - first.yaw)).toBeLessThan(0.02);
    expect(Math.abs(last.bows - first.bows)).toBeLessThan(0.02);
  });
});

describe('her wings', () => {
  it('beat, and rest', () => {
    const poses = frames(8).map((seconds) => wingsAt(seconds));
    expect(Math.min(...poses.map(({ arm }) => arm))).toBeLessThan(-0.4);
    expect(Math.max(...poses.map(({ arm }) => arm))).toBeGreaterThan(0.7);
    const glides = poses.filter(({ arm }) => Math.abs(arm - 0.14) < 0.02).length;
    expect(glides / poses.length).toBeGreaterThan(0.2);
  });

  it('the hand comes after the arm', () => {
    const turn = 1 / 4.4;
    const from = 1;
    const moments = Array.from({ length: 60 }, (_, step) => from + (step / 60) * turn);
    const top = (part: 'arm' | 'hand') =>
      moments.reduce((best, at) => (wingsAt(at)[part] > wingsAt(best)[part] ? at : best), from);
    const late = ((((top('hand') - top('arm')) / turn) % 1) + 1) % 1;
    expect(late).toBeGreaterThan(0.1);
    expect(late).toBeLessThan(0.3);
  });

  it('do not rest when she leaves or brakes, and begin up', () => {
    const hard = frames(6).map((seconds) => wingsAt(seconds, 1));
    expect(hard.filter(({ arm }) => Math.abs(arm - 0.14) < 0.03).length / hard.length).toBeLessThan(
      0.05,
    );
    expect(wingsAt(wingsUp, 1).arm).toBeCloseTo(Math.max(...hard.map(({ arm }) => arm)), 1);
  });
});

describe('a magpie who has been called (LIF-16)', () => {
  const lookingDown = idleAt(8);

  it('leaves what she was doing, and looks', () => {
    expect(readyFrom(lookingDown, 0, 0).bows).toBe(lookingDown.bows);
    const ready = readyFrom(lookingDown, 1, 0);
    expect(ready.bows).toBeCloseTo(0);
    expect(ready.yaw).toBeGreaterThan(0.3);
  });

  it('bends her legs before she jumps', () => {
    expect(readyFrom(lookingDown, 1, 1).bows).toBeGreaterThan(0.3);
  });
});
