import { describe, expect, it } from 'vitest';

import { clearing, granaryAt, heights, hips, landsAt, strollTakes } from './granary.ts';

const step = 1 / 60;
const stroll = Array.from({ length: Math.floor(strollTakes / step) }, (_, frame) => frame * step);

describe('the granary that gets up', () => {
  it('begins and ends in its place, like any other', () => {
    for (const seconds of [0, strollTakes]) {
      const { at, turn, feet } = granaryAt(seconds);
      expect(at.x).toBeCloseTo(clearing.x);
      expect(at.z).toBeCloseTo(clearing.z);
      expect(at.y).toBeCloseTo(heights.low, 1);
      expect(Math.cos(turn)).toBeCloseTo(1);
      for (const foot of feet) expect(foot.y).toBe(0);
    }
  });

  it('never has more than one foot in the air', () => {
    for (const seconds of stroll) {
      expect(granaryAt(seconds).feet.filter(({ y }) => y > 0.02).length).toBeLessThan(2);
    }
  });

  it('has legs that never stretch more than they can, nor slide on the grass', () => {
    for (const seconds of stroll) {
      const [now, next] = [granaryAt(seconds), granaryAt(seconds + step)];
      for (const index of hips.keys()) {
        const [foot, after] = [now.feet[index], next.feet[index]];
        if (!foot || !after) throw new Error('It has lost a foot');
        const slides = Math.hypot(after.x - foot.x, after.z - foot.z);
        expect(slides, `foot ${index} at ${seconds}`).toBeLessThan(0.18);
        expect(foot.y < 0.001 && after.y < 0.001 ? slides : 0).toBeLessThan(0.02);
        expect(Math.hypot(foot.x - now.at.x, foot.z - now.at.z)).toBeLessThan(1.75);
      }
    }
  });

  it('is heard once for each step', () => {
    const steps = stroll.filter((seconds) => landsAt(seconds, step) !== null);
    expect(steps.length).toBeGreaterThan(35);
    expect(steps.length).toBeLessThan(50);
  });
});
