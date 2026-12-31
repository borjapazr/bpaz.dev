import { buoysOnMap } from '@bpaz/map-data';
import { describe, expect, it } from 'vitest';

import { createRace, landsBetween, mooring, leavesAmong, raceLength } from './speedboat.ts';

const frame = 1 / 60;
const usual = createRace(16);
const { takes } = usual;
const metresAt = (seconds: number) => usual.metresAt(seconds);
const racingAt = (seconds: number) => usual.at(seconds);
const race = Array.from({ length: Math.ceil(takes / frame) }, (_, index) => index * frame);

describe('the boat that is in a hurry', () => {
  it('goes the whole way and comes back to its place', () => {
    expect(metresAt(0)).toBe(0);
    expect(metresAt(takes)).toBeCloseTo(raceLength);
    const end = racingAt(takes);
    expect(Math.hypot(end.x - mooring.x, end.z - mooring.z)).toBeLessThan(0.1);
  });

  it('is fast, and never jumps from one place to another', () => {
    const steps = race.map((seconds) => {
      const [now, next] = [racingAt(seconds), racingAt(seconds + frame)];
      expect(Math.abs(next.y - now.y)).toBeLessThan(0.14);
      expect(Math.abs(next.pitch - now.pitch)).toBeLessThan(0.06);
      return Math.hypot(next.x - now.x, next.z - now.z) / frame;
    });
    expect(Math.max(...steps)).toBeGreaterThan(15);
    expect(Math.max(...steps)).toBeLessThan(18);
  });

  it('goes between the buoys and does not touch any', () => {
    for (const seconds of race) {
      const { x, z } = racingAt(seconds);
      for (const buoy of buoysOnMap) {
        expect(Math.hypot(buoy.x - x, buoy.z - z), `at ${seconds}`).toBeGreaterThan(2.6);
      }
    }
  });

  it('falls on the water once for each leap', () => {
    const falls = race.filter((seconds, index) => landsBetween(race[index - 1] ?? 0, seconds) > 0);
    expect(falls.length).toBe(4);
  });

  it('goes faster or slower if somebody is going to be in its way, but it goes (LIF-22)', () => {
    expect(leavesAmong(() => []).race.takes).toBeCloseTo(takes);
    // Somebody who crosses its way at the moment in which it would be there
    const seconds = 10;
    const { x, z } = racingAt(seconds);
    const { race: crossing } = leavesAmong((then) =>
      Math.abs(then - seconds) < 0.3 ? [{ x, z }] : [],
    );
    expect(crossing.takes).not.toBeCloseTo(takes);
    // And with somebody who never moves from there, it is pressed all the same
    expect(leavesAmong(() => [{ x, z }]).race.takes).toBeGreaterThan(10);
  });
});
