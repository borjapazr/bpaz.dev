import { existsSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';

import { layers } from '../layers.ts';
import { isSlow, maySpend, neededToOpen } from './ahead.ts';

const folder = path.join(import.meta.dirname, '../../../public/world');

/** The same ones, with the small picture of the land around. */
const inAHand = (file: string) => (file === 'beyond.avif' ? 'far/beyond.avif' : file);

describe('what is brought ahead (PRF-16)', () => {
  it('are files that exist, and each one once', () => {
    for (const isInHand of [true, false]) {
      const files = neededToOpen(isInHand);
      expect(new Set(files).size).toBe(files.length);
      expect(files.filter((file) => !existsSync(path.join(folder, file)))).toEqual([]);
    }
  });

  it('is everything that opens the map, and in a hand only its beginning', () => {
    const all = neededToOpen(false);
    expect(all.filter((file) => file.endsWith('.glb'))).toHaveLength(layers.length);
    expect(all).not.toContain('ground.avif');
    const some = neededToOpen(true);
    expect(all.slice(0, some.length).map(inAHand)).toEqual(some);
    expect(some.length).toBeLessThan(all.length / 2);
  });

  it('is never the data of who has none to spare', () => {
    expect(maySpend({})).toBe(true);
    expect(maySpend({ saveData: false, effectiveType: '4g' })).toBe(true);
    expect(maySpend({ saveData: true, effectiveType: '4g' })).toBe(false);
    expect(maySpend({ effectiveType: '3g' })).toBe(false);
  });

  it('stops when it is seen that the way is narrow', () => {
    expect(isSlow(260_000, 1300)).toBe(false);
    expect(isSlow(260_000, 1500)).toBe(true);
    expect(isSlow(4000, 300)).toBe(false);
  });
});
