import { festivalIds } from '@bpaz/contracts';
import { describe, expect, it } from 'vitest';

import { dayFor, dayOfTheYear, easterOf, festivalOn, isNewYear } from './year.ts';

const day = (date: string) => new Date(`${date}T00:00:00Z`).getTime() / 86_400_000;

describe('the year on the map (LIF-02)', () => {
  it.each([
    [2024, '2024-03-31'],
    [2025, '2025-04-20'],
    [2026, '2026-04-05'],
    [2027, '2027-03-28'],
    [2038, '2038-04-25'],
  ])('knows when Easter is in %i', (year, date) => {
    expect(easterOf(year)).toBe(day(date));
  });

  it.each([
    ['2026-12-27', 'christmas'],
    ['2027-01-06', 'christmas'],
    ['2027-01-12', null],
    // Carnival Tuesday of 2027
    ['2027-02-09', 'carnival'],
    ['2027-02-11', null],
    ['2027-06-23', 'san-juan'],
    ['2027-07-15', null],
    ['2027-09-20', 'grape-harvest'],
    ['2027-10-31', 'samain'],
    ['2027-11-11', 'magosto'],
    ['2027-11-20', 'christmas'],
  ])('on %s there is %s', (date, festival) => {
    expect(festivalOn(day(date))).toBe(festival);
  });

  it('has a day for each one, and on that day it is on', () => {
    const today = day('2026-12-27');
    const festivals = festivalIds.filter((id) => id !== 'corn');
    expect(festivals.map((id) => festivalOn(dayFor(id, today)))).toEqual(festivals);
    // The corn is there without being anybody's day
    expect(festivalOn(dayFor('corn', today))).toBeNull();
    expect(dayOfTheYear(dayFor('corn', today))).toBe(224);
  });

  it('gives every festival its days', () => {
    const year = Array.from({ length: 365 }, (_, index) => festivalOn(day('2027-01-01') + index));
    expect(new Set(year.filter((one) => one !== null))).toEqual(
      new Set(festivalIds.filter((id) => id !== 'corn')),
    );
  });

  it('begins with fireworks, for a quarter of an hour', () => {
    expect(isNewYear({ day: day('2027-01-01'), hour: 0.1 })).toBe(true);
    expect(isNewYear({ day: day('2027-01-01'), hour: 0.3 })).toBe(false);
    expect(isNewYear({ day: day('2026-12-31'), hour: 0.1 })).toBe(false);
    expect(isNewYear({ day: day('2026-12-31'), hour: 23.99 })).toBe(false);
  });
});
