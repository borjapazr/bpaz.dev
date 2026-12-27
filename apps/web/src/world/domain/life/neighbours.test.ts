import { describe, expect, it } from 'vitest';

import { pitch, playerOnPitch, silAt, surferAt, surferCount, teamSize } from './neighbours.ts';

const minutes = Array.from({ length: 1500 }, (_, index) => index / 10);
const shortest = (one: number, other: number) =>
  Math.abs(Math.atan2(Math.sin(one - other), Math.cos(one - other)));

describe('the boat of the Sil', () => {
  it('goes up and down without jumps, and turns slowly', () => {
    for (const seconds of minutes) {
      const [now, next] = [silAt(seconds), silAt(seconds + 0.1)];
      expect(Math.hypot(next.x - now.x, next.z - now.z)).toBeLessThan(0.05);
      expect(shortest(now.turn, next.turn)).toBeLessThan(0.08);
    }
  });

  it('sails with its bow first', () => {
    for (const seconds of [35, 105]) {
      const [now, next] = [silAt(seconds), silAt(seconds + 0.1)];
      const way = Math.atan2(-(next.z - now.z), next.x - now.x);
      expect(shortest(way, now.turn)).toBeLessThan(0.1);
    }
  });
});

describe('the surfers', () => {
  it('stay on the water, away from the beach and from each other', () => {
    for (const seconds of minutes) {
      const all = Array.from({ length: surferCount }, (_, index) => surferAt(index, seconds));
      for (const [index, one] of all.entries()) {
        expect(one.x).toBeLessThan(31.6);
        for (const other of all.slice(index + 1)) {
          expect(Math.hypot(one.x - other.x, one.z - other.z)).toBeGreaterThan(1.2);
        }
      }
    }
  });
});

describe('the match', () => {
  it('has everybody on the pitch', () => {
    for (const seconds of minutes) {
      for (let index = 0; index < teamSize * 2; index++) {
        const { x, z } = playerOnPitch(index, seconds);
        expect(Math.abs(x)).toBeLessThanOrEqual(pitch.long);
        expect(Math.abs(z)).toBeLessThanOrEqual(pitch.wide);
      }
    }
  });
});
