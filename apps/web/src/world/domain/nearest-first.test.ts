import { describe, expect, it } from 'vitest';

import { awayFrom, isSeenWhole, nextToBring, wholeFrom } from './nearest-first.ts';

const box = { from: { x: 0, y: 0, z: 0 }, to: { x: 30, y: 12, z: 30 } };

describe('which version of a town is seen (PRF-11)', () => {
  it('is the whole one from nearer on a big screen than on a phone', () => {
    const [phone, laptop] = [wholeFrom(2780, true), wholeFrom(2650)];
    expect(phone).toBeGreaterThan(60);
    expect(phone).toBeLessThan(80);
    expect(laptop).toBeGreaterThan(phone);
    expect(wholeFrom(20_000)).toBeLessThan(200);
  });

  it('counts from its nearest wall, and inside of it from nowhere', () => {
    expect(awayFrom(box, { x: 15, y: 5, z: 15 })).toBe(0);
    expect(awayFrom(box, { x: 15, y: 52, z: 15 })).toBe(40);
    expect(awayFrom(box, { x: -30, y: 5, z: -40 })).toBe(50);
  });

  it('does not change back and forth with somebody who does not know where to stay', () => {
    expect(isSeenWhole(79, 80, false)).toBe(true);
    expect(isSeenWhole(84, 80, true)).toBe(true);
    expect(isSeenWhole(84, 80, false)).toBe(false);
    expect(isSeenWhole(95, 80, true)).toBe(false);
  });

  it('brings the nearest first, and on a phone only what is going to be seen', () => {
    const missing = [
      { name: 'vigo', away: 130 },
      { name: 'village', away: 12 },
      { name: 'santiago', away: 40 },
    ];
    expect(nextToBring(missing, 80, true)?.name).toBe('village');
    const rest = missing.slice(0, 1);
    expect(nextToBring(rest, 80, true)).toBeNull();
    expect(nextToBring(rest, 80, false)?.name).toBe('vigo');
    expect(nextToBring([], 80, false)).toBeNull();
  });
});
