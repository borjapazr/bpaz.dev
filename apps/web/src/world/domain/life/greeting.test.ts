import { describe, expect, it } from 'vitest';

import { glanceAt, handUp } from './greeting.ts';

const him = { x: 36.6, y: 5.5, z: 0.1, turn: 0 };

describe('Borja says hello (LIF-04)', () => {
  it('looks at whoever is in front, at one side and above', () => {
    expect(glanceAt({ x: 36.6, y: 5.5, z: 9 }, him).yaw).toBeCloseTo(0);
    expect(glanceAt({ x: 42, y: 5.5, z: 5.5 }, him).yaw).toBeCloseTo(Math.PI / 4);
    expect(glanceAt({ x: 30, y: 5.5, z: 6.7 }, him).yaw).toBeCloseTo(-Math.PI / 4);
    expect(glanceAt({ x: 36.6, y: 9, z: 10 }, him).pitch).toBeGreaterThan(0.2);
  });

  it('has a neck: it does not turn all the way, nor look at somebody behind', () => {
    expect(glanceAt({ x: 46, y: 5.5, z: 0 }, him).yaw).toBeLessThan(1.2);
    expect(glanceAt({ x: 36.6, y: 5.5, z: -9 }, him)).toEqual({ yaw: 0, pitch: 0 });
    expect(glanceAt({ x: 36.6, y: 90, z: 150 }, him)).toEqual({ yaw: 0, pitch: 0 });
  });

  it('counts his turn, wherever he is facing', () => {
    const turned = { ...him, turn: Math.PI / 4 };
    expect(glanceAt({ x: 42, y: 5.5, z: 5.5 }, turned).yaw).toBeCloseTo(0);
  });

  it('raises his hand a moment after somebody arrives, and brings it down', () => {
    expect(handUp(0)).toBe(0);
    expect(handUp(1.8)).toBe(1);
    expect(handUp(5)).toBe(0);
    // They are still there
    expect(handUp(15)).toBe(1);
  });

  it('never moves it with a jerk', () => {
    const steps = Array.from({ length: 2400 }, (_, index) => handUp(index / 60));
    const biggest = Math.max(...steps.map((up, index) => Math.abs(up - (steps[index - 1] ?? up))));
    expect(biggest).toBeLessThan(0.05);
  });
});
