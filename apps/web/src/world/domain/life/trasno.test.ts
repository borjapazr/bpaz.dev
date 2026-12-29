import { describe, expect, it } from 'vitest';

import { trasnoAt } from './trasno.ts';

const poses = Array.from({ length: 60 * 30 }, (_, frame) => trasnoAt(frame / 60));

describe('the trasno (LIF-16)', () => {
  it('says hello with the hand of the hole, now and then', () => {
    const up = poses.filter(({ hand }) => hand > 0.9).length / poses.length;
    expect(up).toBeGreaterThan(0.15);
    expect(up).toBeLessThan(0.5);
    // And he only waves it when it is up
    for (const { hand, waves } of poses) expect(Math.abs(waves)).toBeLessThanOrEqual(hand);
  });

  it('looks at who has found him while he says hello', () => {
    const greeting = poses.filter(({ hand }) => hand === 1);
    expect(greeting.length).toBeGreaterThan(0);
    for (const { yaw } of greeting) expect(yaw).toBeCloseTo(0);
  });

  it('never breaks his neck', () => {
    for (const { yaw, pitch, roll } of poses) {
      expect(Math.max(Math.abs(yaw), Math.abs(pitch), Math.abs(roll))).toBeLessThan(0.4);
    }
  });
});
