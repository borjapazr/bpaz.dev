import { describe, expect, it } from 'vitest';

import { readingLine, readNow } from './reading.ts';

const screen = { height: 900, most: 1100 };
// Five stages, one after another, and the contact at the very end of the page
const texts = [
  { top: 420, bottom: 540 },
  { top: 540, bottom: 700 },
  { top: 700, bottom: 820 },
  { top: 1500, bottom: 1700 },
  { top: 1840, bottom: 1960 },
];

describe('what is being read (WEB-08)', () => {
  it('is the first text at the top of the page and the last one at the bottom', () => {
    expect(readNow(texts, { ...screen, scrolled: 0 })).toBe(0);
    expect(readNow(texts, { ...screen, scrolled: 1100 })).toBe(4);
  });

  it('gives every text its turn, in order', () => {
    const turns = Array.from({ length: 1101 }, (_, scrolled) =>
      readNow(texts, { ...screen, scrolled }),
    ).filter((text) => text >= 0);
    expect([...new Set(turns)]).toEqual([0, 1, 2, 3, 4]);
    expect(turns.toSorted((one, other) => one - other)).toEqual(turns);
  });

  it('is nothing where no text talks about the map', () => {
    expect(readNow(texts, { ...screen, scrolled: 620 })).toBe(-1);
    expect(readNow([], { ...screen, scrolled: 0 })).toBe(-1);
  });

  it('works on a page that does not scroll', () => {
    expect(readingLine({ scrolled: 0, most: 0, height: 900 })).toBeCloseTo(306);
  });
});
