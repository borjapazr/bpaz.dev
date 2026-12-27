import { describe, expect, it } from 'vitest';

import { add, lengthOf } from '../vector.ts';
import {
  boulderAt,
  boulderRadius,
  chaseTakes,
  explorerAt,
  explorerTall,
  isRolling,
  sinkAt,
} from './chase.ts';

const step = 1 / 60;
const chase = Array.from({ length: Math.floor(chaseTakes / step) }, (_, frame) => frame * step);
const apart = (a: Parameters<typeof add>[0], b: Parameters<typeof add>[1]) =>
  lengthOf(add(a, b, -1));

describe('the torc of the hillfort', () => {
  it('has a stone that rolls behind him and never catches him', () => {
    for (const seconds of chase) {
      const [{ at }, him] = [boulderAt(seconds), explorerAt(seconds)];
      const chest = { x: him.x, y: him.y + him.up + explorerTall * 0.5, z: him.z };
      expect(apart(at, chest), `at ${seconds.toFixed(2)}`).toBeGreaterThan(boulderRadius + 0.12);
    }
  });

  it('comes close enough to be worth running', () => {
    const gaps = chase
      .filter(isRolling)
      .map((seconds) => apart(boulderAt(seconds).at, explorerAt(seconds)));
    expect(Math.min(...gaps)).toBeLessThan(1.6);
  });

  it('never has anybody who jumps from one place to another', () => {
    for (const seconds of chase) {
      const [now, next] = [seconds, seconds + step];
      expect(apart(boulderAt(now).at, boulderAt(next).at), `stone at ${now}`).toBeLessThan(0.25);
      expect(apart(explorerAt(now), explorerAt(next)), `him at ${now}`).toBeLessThan(0.2);
    }
  });

  it('gives him back his hat', () => {
    expect(explorerAt(0).hat).toBeNull();
    expect(explorerAt(10).hat).not.toBeNull();
    expect(explorerAt(chaseTakes - 1).hat).toBeNull();
  });

  it('starts when he takes it', () => {
    expect(explorerAt(0.2).hasTorc).toBe(false);
    expect(sinkAt(0.2)).toBe(0);
    expect(explorerAt(2).hasTorc).toBe(true);
    expect(sinkAt(2)).toBeCloseTo(0.3);
  });
});
