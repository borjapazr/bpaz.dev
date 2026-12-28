import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { dearest } from '../domain/limits.ts';
import { createSqliteAllowance } from './sqlite-allowance.ts';

const usage = { inputTokens: 1_000_000, outputTokens: 0 };
const limits = { perVisitorPerDay: 3, perVisitorPerMinute: 2, dollarsPerDay: 0.35, atOnce: 3 };
let moment = new Date('2026-12-26T10:00:00Z');
let allowance: ReturnType<typeof createSqliteAllowance>;

beforeEach(() => {
  moment = new Date('2026-12-26T10:00:00Z');
  allowance = createSqliteAllowance({
    file: ':memory:',
    limits,
    prices: { input: 0.1, output: 0.5 },
    now: () => moment,
  });
});
afterEach(() => {
  allowance.close();
});

/** Asks, is answered, and pays what it was. */
const ask = (visitor: string): boolean => {
  const place = allowance.reserve(visitor);
  place?.settle(usage);
  place?.leave();
  return place !== null;
};
const later = (minutes: number) => {
  moment = new Date(moment.getTime() + minutes * 60_000);
};

describe('what each visitor may ask', () => {
  it('slows down who asks too fast, and forgives after a minute', () => {
    expect([ask('ana'), ask('ana'), ask('ana')]).toEqual([true, true, false]);
    expect(ask('brais')).toBe(true);
    later(2);
    expect(ask('ana')).toBe(true);
  });

  it('stops everybody when the money of the day is spent', () => {
    expect(['a', 'b', 'c', 'd'].map(ask)).toEqual([true, true, true, true]);
    expect(ask('new')).toBe(false);
  });

  it('starts again the next day', () => {
    for (const visitor of ['a', 'b', 'c', 'd']) ask(visitor);
    later(24 * 60);
    expect(ask('a')).toBe(true);
  });
});

describe('many at the same time (SEC-06)', () => {
  it('counts a question before asking the model, and not when it has answered', () => {
    const places = Array.from({ length: 500 }, () => allowance.reserve('ana'));
    expect(places.filter(Boolean)).toHaveLength(limits.perVisitorPerMinute);
  });

  it('answers only a few at once, whoever they are, and the next one when one ends', () => {
    const places = Array.from({ length: 500 }, (_, index) => allowance.reserve(`visitor ${index}`));
    expect(places.filter(Boolean)).toHaveLength(limits.atOnce);
    places[0]?.leave();
    // Twice is once: it is not a place for two
    places[0]?.leave();
    expect(allowance.reserve('next')).not.toBeNull();
    expect(allowance.reserve('and another')).toBeNull();
  });

  it('cannot spend more than what there is for a day, however many come', () => {
    allowance.close();
    const prices = { input: 0.1, output: 0.5 };
    const wide = {
      perVisitorPerDay: 99,
      perVisitorPerMinute: 99,
      dollarsPerDay: 0.35,
      atOnce: 9999,
    };
    allowance = createSqliteAllowance({
      file: ':memory:',
      limits: wide,
      prices,
      now: () => moment,
    });
    const asked = Array.from({ length: 5000 }, (_, index) => allowance.reserve(`bot ${index}`));
    const most = (dearest.inputTokens * prices.input + dearest.outputTokens * prices.output) / 1e6;
    expect(asked.filter(Boolean).length * most).toBeLessThan(wide.dollarsPerDay + most);
  });
});
