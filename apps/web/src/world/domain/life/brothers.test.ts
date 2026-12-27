import { describe, expect, it } from 'vitest';

import {
  borjaPlace,
  dareAt,
  isForBoth,
  type Plan,
  planFor,
  plans,
  prankTakes,
  runsHome,
  wayHome,
} from './brothers.ts';

const chances = Array.from({ length: 200 }, (_, index) => (index + 0.5) / 200);
const seen = (outside: Parameters<typeof planFor>[0], isHome = false) =>
  new Set(chances.map((chance) => planFor(outside, chance, isHome)));
const day = { night: 0, rain: 0 };
const night = { night: 1, rain: 0 };

describe('what the brothers are up to', () => {
  it('changes with the hour, and he is not always there', () => {
    expect(seen(day)).toEqual(new Set<Plan>(['game', 'horns', 'hose', 'away']));
    expect(seen(night)).toEqual(new Set<Plan>(['duel', 'away']));
  });

  it('is nothing when it rains', () => {
    expect(seen({ night: 0, rain: 0.8 })).toEqual(new Set<Plan>(['away']));
    expect(seen({ night: 1, rain: 0.8 })).toEqual(new Set<Plan>(['away']));
  });

  it('leaves Borja in his square for who comes to see him', () => {
    for (const outside of [day, night]) {
      expect([...seen(outside, true)].filter(isForBoth)).toEqual([]);
    }
    expect(plans.filter(isForBoth)).toEqual(['game', 'duel']);
  });

  it('has a way home that ends in his place, in the time that the camera takes to arrive', () => {
    const end = wayHome.at(wayHome.length);
    expect(Math.hypot(end.x - borjaPlace.x, end.z - borjaPlace.z)).toBeLessThan(0.01);
    expect(wayHome.length / runsHome.speed).toBeLessThan(3);
  });

  it('has horns that go up and down', () => {
    expect(dareAt(0)).toBe(0);
    expect(dareAt(5)).toBe(1);
    expect(dareAt(prankTakes - 0.001)).toBeLessThan(0.01);
  });
});
