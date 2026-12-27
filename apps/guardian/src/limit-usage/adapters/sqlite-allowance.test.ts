import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { createSqliteAllowance } from './sqlite-allowance.ts';

const usage = { inputTokens: 1_000_000, outputTokens: 0 };
const limits = { perVisitorPerDay: 3, perVisitorPerMinute: 2, dollarsPerDay: 0.35 };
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

const later = (minutes: number) => {
  moment = new Date(moment.getTime() + minutes * 60_000);
};

describe('what each visitor may ask', () => {
  it('slows down who asks too fast, and forgives after a minute', () => {
    allowance.record('ana', usage);
    allowance.record('ana', usage);
    expect(allowance.canAsk('ana')).toBe(false);
    expect(allowance.canAsk('brais')).toBe(true);
    later(2);
    expect(allowance.canAsk('ana')).toBe(true);
  });

  it('stops everybody when the money of the day is spent', () => {
    for (const visitor of ['a', 'b', 'c', 'd']) allowance.record(visitor, usage);
    expect(allowance.canAsk('new')).toBe(false);
  });

  it('starts again the next day', () => {
    for (const visitor of ['a', 'b', 'c', 'd']) allowance.record(visitor, usage);
    later(24 * 60);
    expect(allowance.canAsk('a')).toBe(true);
  });
});
