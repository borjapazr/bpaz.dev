import { describe, expect, it } from 'vitest';

import { eyesAt, readingPlace } from './reading-place.ts';

/** A page of five screens with four parts. */
const [screen, page] = [900, 4500];
const parts = [600, 1500, 2700, 4300];
const at = (scrolled: number) => {
  const up = (page - screen) * scrolled;
  return readingPlace(
    parts.map((top) => top - up),
    page - up,
    eyesAt(screen, scrolled),
  );
};

describe('where somebody is reading', () => {
  it('is before the first part when they arrive, and in the last one at the end', () => {
    expect(at(0).index).toBe(-1);
    expect(at(1).index).toBe(parts.length - 1);
  });

  it('goes through all of them in order, without going back', () => {
    const way = Array.from({ length: 101 }, (_, step) => at(step / 100));
    expect([...new Set(way.map(({ index }) => index))]).toEqual([-1, 0, 1, 2, 3]);
    const far = way.map(({ index, part }) => index + part);
    expect(far).toEqual(far.toSorted((a, b) => a - b));
  });
});
