import { describe, expect, it } from 'vitest';

import { bikeAt, flightTakes, parkedBikes } from './flight.ts';

const frames = Array.from({ length: Math.ceil(flightTakes * 30) }, (_, frame) => frame / 30);

describe('the flight of the four bikes (LIF-06)', () => {
  it('begins and ends where each one was lying', () => {
    for (const [index, home] of parkedBikes.entries()) {
      for (const seconds of [0, flightTakes]) {
        const pose = bikeAt(seconds, index);
        expect(Math.hypot((pose?.x ?? 0) - home.x, (pose?.z ?? 0) - home.z)).toBeLessThan(0.02);
        expect(pose?.stands).toBeCloseTo(0);
        expect(pose?.rider).toBeCloseTo(0);
      }
      expect(bikeAt(flightTakes + 1, index)).toBeNull();
    }
  });

  it.each([...parkedBikes.keys()])('never jumps from one place to another: bike %i', (index) => {
    const poses = frames.map((seconds) => bikeAt(seconds, index)).filter((pose) => pose !== null);
    const steps = poses.slice(1).map((pose, at) => {
      const { x, y, z } = poses[at] ?? pose;
      return Math.hypot(pose.x - x, pose.y - y, pose.z - z);
    });
    expect(Math.max(...steps)).toBeLessThan(0.75);
  });

  it('goes over the lighthouse and never through it', () => {
    const all = frames.map((seconds) => bikeAt(seconds, 0)).filter((pose) => pose !== null);
    expect(Math.max(...all.map(({ y }) => y))).toBeGreaterThan(14);
    expect(Math.min(...all.map(({ x, z }) => Math.hypot(x + 57, z - 11)))).toBeGreaterThan(6);
  });

  it('keeps the four apart', () => {
    const gaps = frames.map((seconds) => {
      const [one, two] = [bikeAt(seconds, 0), bikeAt(seconds, 1)];
      return one && two ? Math.hypot(one.x - two.x, one.y - two.y, one.z - two.z) : Infinity;
    });
    expect(Math.min(...gaps)).toBeGreaterThan(0.8);
  });
});
