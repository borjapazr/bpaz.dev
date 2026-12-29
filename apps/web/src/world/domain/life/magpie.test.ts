import { describe, expect, it } from 'vitest';

import { idleAt, idleTakes, readyFrom, wingsAt, wingsUp } from './magpie.ts';

const frames = (seconds: number) =>
  Array.from({ length: Math.round(seconds * 60) }, (_, frame) => frame / 60);

describe('a magpie on her own (LIF-06)', () => {
  it('stays on her path, and never under it', () => {
    for (const seconds of frames(idleTakes * 2)) {
      const { ahead, up, bows, yaw } = idleAt(seconds);
      expect(ahead).toBeGreaterThanOrEqual(0);
      expect(ahead).toBeLessThan(0.2);
      expect(up).toBeGreaterThanOrEqual(-0.0001);
      expect(Math.abs(bows)).toBeLessThan(1.05);
      // No bird sees her own back
      expect(Math.abs(yaw)).toBeLessThan(1.2);
    }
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
    expect(Math.abs(last.ahead - first.ahead)).toBeLessThan(0.01);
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
  const takingSomething = idleAt(7.7);

  it('leaves what she was doing, and looks', () => {
    expect(readyFrom(takingSomething, 0, 0)).toMatchObject({
      bows: takingSomething.bows,
      ahead: takingSomething.ahead,
    });
    const ready = readyFrom(takingSomething, 1, 0);
    expect(ready.bows).toBeCloseTo(0);
    expect(ready.ahead).toBe(0);
    expect(ready.yaw).toBeGreaterThan(0.3);
  });

  it('bends her legs before she jumps', () => {
    expect(readyFrom(takingSomething, 1, 1).bows).toBeGreaterThan(0.3);
  });
});
