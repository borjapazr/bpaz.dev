import { fieldStates } from '@bpaz/contracts';
import { describe, expect, it } from 'vitest';

import { fieldOn, seasonOn } from './season.ts';

/** Days of a year with no 29 February. */
const january = 15;
const march = 75;
const june = 174;
const august = 224;
const september = 268;
const december = 361;

describe('the fields through the year (LIF-01)', () => {
  it('has turnips in winter, and no corn', () => {
    for (const day of [january, december]) {
      const { corn, turnips, vines } = seasonOn(day);
      expect({ corn, turnips, vines }).toEqual({ corn: 0, turnips: 1, vines: 0 });
    }
    expect(seasonOn(320).woods).toBe(1);
    expect(seasonOn(august).woods).toBe(0);
    expect(seasonOn(march).flowers).toBeGreaterThan(0.9);
  });

  it('has corn that grows until August, and is picked in September', () => {
    expect(seasonOn(june).corn).toBeGreaterThan(0.4);
    expect(seasonOn(june).corn).toBeLessThan(0.8);
    expect(seasonOn(august)).toMatchObject({ corn: 1, tassels: 1, picked: 0, turnips: 0 });
    expect(seasonOn(september).picked).toBeGreaterThan(0.3);
    expect(seasonOn(september).picked).toBeLessThan(1);
  });

  it('never has two crops on the same land, nor changes from one day to the next', () => {
    const year = Array.from({ length: 365 }, (_, index) => seasonOn(index + 1));
    expect(
      year.filter(({ corn, picked, turnips }) => corn * (1 - picked) > 0.05 && turnips > 0.05),
    ).toEqual([]);
    const jumps = year.map(({ turnips, vines }, index) => {
      const before = year.at(index - 1);
      return Math.max(
        Math.abs(turnips - (before?.turnips ?? 0)),
        Math.abs(vines - (before?.vines ?? 0)),
      );
    });
    expect(Math.max(...jumps)).toBeLessThan(0.15);
  });

  it('says what a neighbour would say', () => {
    expect([january, 110, june, august, september, 285, december].map(fieldOn)).toEqual([
      'resting',
      'ploughed',
      'growing',
      'full',
      'harvest',
      'stubble',
      'resting',
    ]);
    const all = new Set(Array.from({ length: 365 }, (_, index) => fieldOn(index + 1)));
    expect(all).toEqual(new Set(fieldStates));
  });
});
