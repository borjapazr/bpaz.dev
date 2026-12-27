import { describe, expect, it } from 'vitest';

import { add, lengthOf } from '../vector.ts';
import { meadow } from './game.ts';
import { bowAt, bows, flyerAt, kiteAt, stringAt } from './kite.ts';
import { dropAt, drops, jumperAt, splashAge } from './puddles.ts';
import { nightTakes, stargazerAt } from './stars.ts';

const moments = Array.from({ length: 1800 }, (_, index) => index / 30);
const apart = (a: Parameters<typeof add>[0], b: Parameters<typeof add>[1]) =>
  lengthOf(add(a, b, -1));

describe('the kite of the meadow', () => {
  it('flies over the trees and the roofs, and never jumps', () => {
    for (const seconds of moments) {
      const kite = kiteAt(seconds);
      const lowest = bowAt(bows - 1, seconds);
      expect(lowest.y - meadow.y, `at ${seconds}`).toBeGreaterThan(4.2);
      expect(apart(kite, kiteAt(seconds + 1 / 60))).toBeLessThan(0.06);
    }
  });

  it('has a string from his hand to its middle', () => {
    for (const seconds of moments.filter((_, index) => index % 30 === 0)) {
      expect(apart(stringAt(1, seconds), kiteAt(seconds))).toBeLessThan(0.01);
      expect(apart(stringAt(0, seconds), flyerAt(seconds))).toBeLessThan(1.6);
      const long = apart(stringAt(0, seconds), stringAt(1, seconds));
      expect(long).toBeGreaterThan(5);
      expect(long).toBeLessThan(12);
    }
  });
});

describe('the puddle of the square', () => {
  it('splashes when he falls on it, and not before', () => {
    const steps = moments.map((seconds, index) => ({
      before: jumperAt(moments[index - 1] ?? 0).stance.up,
      now: jumperAt(seconds).stance.up,
      age: splashAge(seconds) ?? 1,
    }));
    const falls = steps.filter(({ before, now }) => before > 0 && now === 0);
    expect(falls.length).toBeGreaterThan(20);
    expect(Math.max(...falls.map(({ age }) => age))).toBeLessThan(0.05);
    const inTheAir = steps.filter(({ now }) => now > 0);
    expect(Math.min(...inTheAir.map(({ age }) => age))).toBeGreaterThan(0.5);
  });

  it('has drops that go up, out and down again', () => {
    for (let index = 0; index < drops; index++) {
      expect(dropAt(index, 0.12).y).toBeGreaterThan(0.1);
      expect(dropAt(index, 0.61).y).toBeLessThan(0.05);
      expect(Math.hypot(dropAt(index, 0.5).x, dropAt(index, 0.5).z)).toBeLessThan(1.2);
    }
  });
});

describe('a night of stars', () => {
  it('has both of them lying, side by side, and it ends as it begins', () => {
    const [mauro, borja] = [stargazerAt('mauro', 6), stargazerAt('borja', 6)];
    expect([mauro.lies, borja.lies]).toEqual([true, true]);
    expect(Math.abs(mauro.x - borja.x)).toBeGreaterThan(0.6);
    expect(stargazerAt('mauro', nightTakes - 0.001).pose.right[1]).toBeCloseTo(
      stargazerAt('mauro', 0).pose.right[1],
    );
  });
});
