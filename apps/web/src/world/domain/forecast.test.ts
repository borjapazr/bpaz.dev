import { describe, expect, it } from 'vitest';

import { type Forecast, foretold, noForecast, weatherOfCode } from './forecast.ts';
import { galicianTime, momentOf } from './hours.ts';

describe('the weather that it is there (LIF-19)', () => {
  it('has one of ours for each code of the meteorologists', () => {
    expect([0, 1, 2, 3].map(weatherOfCode)).toEqual(['clear', 'clear', 'clouds', 'clouds']);
    expect([45, 48].map(weatherOfCode)).toEqual(['fog', 'fog']);
    expect(new Set([51, 53, 55, 56, 57].map(weatherOfCode))).toEqual(new Set(['drizzle']));
    expect(new Set([61, 65, 67, 71, 77, 80, 82, 86].map(weatherOfCode))).toEqual(new Set(['rain']));
    expect(new Set([95, 96, 99].map(weatherOfCode))).toEqual(new Set(['storm']));
  });

  const forecast: Forecast = { from: 7200, hours: ['clear', 'rain'] };

  it('knows the one of each hour, and nothing before or after', () => {
    expect(foretold(forecast, 7200)).toBe('clear');
    expect(foretold(forecast, 7200 + 3599)).toBe('clear');
    expect(foretold(forecast, 7200 + 3600)).toBe('rain');
    expect(foretold(forecast, 7199)).toBeUndefined();
    expect(foretold(forecast, 7200 + 7200)).toBeUndefined();
    expect(foretold(noForecast, 0)).toBeUndefined();
  });

  it('is asked by the clock of there, in winter and in summer', () => {
    for (const now of ['2026-12-30T10:20:00Z', '2026-07-01T22:45:00Z']) {
      const moment = new Date(now);
      expect(momentOf(galicianTime(moment))).toBeCloseTo(moment.getTime() / 1000, 0);
    }
  });
});
