import { describe, expect, it } from 'vitest';

import { layOut, type Spot } from './one-sheet.ts';

const share = (one: Spot, other: Spot) =>
  one.x < other.x + other.width &&
  other.x < one.x + one.width &&
  one.y < other.y + other.height &&
  other.y < one.y + one.height;

/** Always the same ones. */
const sizes = Array.from({ length: 40 }, (_, index) => ({
  width: 40 + ((index * 73) % 480),
  height: 30 + ((index * 137) % 500),
}));

describe('the sheet where the signs of a town hang', () => {
  const { sheet, spots } = layOut(sizes);

  it('has all of them, each one of its size and in the order that it was given', () => {
    expect(spots.map(({ width, height }) => ({ width, height }))).toEqual(sizes);
  });

  it('none over another, and none out of it', () => {
    for (const [index, one] of spots.entries()) {
      expect(one.x + one.width).toBeLessThanOrEqual(sheet.width);
      expect(one.y + one.height).toBeLessThanOrEqual(sheet.height);
      expect(spots.slice(index + 1).some((other) => share(one, other))).toBe(false);
    }
  });

  it('wastes little, and any card can take it', () => {
    const drawn = sizes.reduce((sum, { width, height }) => sum + width * height, 0);
    expect(drawn / (sheet.width * sheet.height)).toBeGreaterThan(0.7);
    expect(Math.max(sheet.width, sheet.height)).toBeLessThan(4096);
  });

  it('can be only one', () => {
    expect(layOut([{ width: 10, height: 20 }]).sheet).toEqual({ width: 10, height: 20 });
  });
});
