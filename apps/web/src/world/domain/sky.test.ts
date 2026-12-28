import { weatherIds } from '@bpaz/contracts';
import { describe, expect, it } from 'vitest';

import { daylightOf, galicianTime, lightAt, moonPhase, sunAt } from './hours.ts';
import { weatherOf } from './weather.ts';

const dayOf = (year: number, month: number, day: number) =>
  Date.UTC(year, month - 1, day) / 86_400_000;

const wayOf = (course: number) => Math.atan2(sunAt(course).x, -sunAt(course).z);

describe('where the sun is seen (LIF-10)', () => {
  /** What there is of sky in the general view, from the horizon up. */
  const skyOfTheCountry = 0.077;

  it('is over the sea of the north by day, where the whole country has it in front', () => {
    for (const course of [0.12, 0.3, 0.5, 0.7]) {
      expect(sunAt(course).y).toBeGreaterThan(0.02);
      expect(sunAt(course).y).toBeLessThan(skyOfTheCountry - 0.02);
    }
    // Next to where the general view looks, which is to the north-east
    expect(Math.abs(wayOf(0.5) - 0.54)).toBeLessThan(0.2);
  });

  it('comes up on the right, goes down in the west and is not there at night', () => {
    const ways = [0.05, 0.2, 0.4, 0.6, 0.8, 0.95].map(wayOf);
    expect(ways).toEqual(ways.toSorted((one, other) => other - one));
    expect(wayOf(0.97)).toBeLessThan(-0.6);
    for (const course of [0, 1]) expect(sunAt(course).y).toBeLessThan(0.005);
  });
});

describe('the hour of Galicia (LIF-01)', () => {
  it('is the one of there, whatever the clock of the visitor says', () => {
    expect(galicianTime(new Date('2026-12-27T08:30:00Z'))).toEqual({
      hour: 9.5,
      day: dayOf(2026, 12, 27),
      offset: 1,
    });
    // Already tomorrow there, and in summer time
    expect(galicianTime(new Date('2026-07-10T22:30:00Z'))).toEqual({
      hour: 0.5,
      day: dayOf(2026, 7, 11),
      offset: 2,
    });
  });

  // https://www.timeanddate.com/sun/spain/santiago-de-compostela
  it.each([
    ['midwinter', dayOf(2026, 12, 21), 1, 9.05, 18.05],
    ['midsummer', dayOf(2026, 6, 21), 2, 6.85, 22.3],
    ['the equinox', dayOf(2026, 3, 20), 1, 7.65, 19.75],
  ])('knows when the sun comes up in %s', (_, day, offset, rises, sets) => {
    const daylight = daylightOf(day, offset);
    expect(Math.abs(daylight.rises - rises)).toBeLessThan(0.2);
    expect(Math.abs(daylight.sets - sets)).toBeLessThan(0.2);
  });

  it('is night at night and day at midday, in any season', () => {
    for (const [day, offset] of [
      [dayOf(2026, 12, 21), 1],
      [dayOf(2026, 6, 21), 2],
    ] as const) {
      const daylight = daylightOf(day, offset);
      expect(lightAt(3, daylight).day).toBe(0);
      expect(lightAt(14, daylight).day).toBeGreaterThan(0.95);
      expect(lightAt(daylight.sets, daylight).gold).toBeGreaterThan(0.5);
    }
  });

  it('never jumps from one minute to the next', () => {
    const daylight = daylightOf(dayOf(2026, 12, 27), 1);
    const lights = Array.from({ length: 24 * 60 + 1 }, (_, minute) =>
      lightAt(minute / 60, daylight),
    );
    const jumps = lights.slice(1).map((light, index) => {
      const before = lights[index];
      return before
        ? Math.abs(light.day - before.day) +
            Math.abs(light.gold - before.gold) +
            Math.abs(light.pink - before.pink)
        : 1;
    });
    expect(Math.max(...jumps)).toBeLessThan(0.06);
  });

  it('has the moon of each night', () => {
    // Full on the 24th of December of 2026, new on the 9th
    expect(moonPhase(dayOf(2026, 12, 24), 2)).toBeCloseTo(0.5, 1);
    const isNew = moonPhase(dayOf(2026, 12, 9), 1);
    expect(Math.min(isNew, 1 - isNew)).toBeLessThan(0.04);
  });
});

const year = (from: number, days: number) =>
  Array.from({ length: days }, (_, day) => weatherOf(from + day, 13));
const partClear = (days: readonly string[]) =>
  days.filter((weather) => weather === 'clear').length / days.length;

describe('the weather (LIF-01)', () => {
  it('is the same for everybody on the same day', () => {
    expect(weatherOf(20_814, 10)).toBe(weatherOf(20_814, 11.9));
  });

  it('has a bit of everything in a year, and more sun in summer', () => {
    const start = dayOf(2026, 1, 1);
    expect(new Set(year(start, 365))).toEqual(new Set(weatherIds));
    expect(partClear(year(dayOf(2026, 6, 25), 80))).toBeGreaterThan(partClear(year(start, 75)));
  });
});
