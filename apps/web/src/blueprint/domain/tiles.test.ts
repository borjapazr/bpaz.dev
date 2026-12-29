import { describe, expect, it } from 'vitest';

import { sheet, sheets } from './sheet.ts';
import { mostTiles, tiles, tilesUnder } from './tiles.ts';

describe('the country in pieces', () => {
  it('covers all of it, with nothing twice', () => {
    const area = tiles.reduce((sum, { width, height }) => sum + width * height, 0);
    expect(area).toBe(sheets.east.to * sheet.height);
    expect(new Set(tiles.map(({ id }) => id)).size).toBe(tiles.length);
  });

  it('gives the piece where the light is, and first', () => {
    const [first] = tilesUnder({ x: 1010, y: 350 }, 170);
    expect(first).toMatchObject({ id: '2-0' });
  });

  it('gives only what the circle touches', () => {
    expect(tilesUnder({ x: 200, y: 250 }, 150).map(({ id }) => id)).toEqual(['0-0']);
    expect(tilesUnder({ x: 400, y: 500 }, 40)).toHaveLength(4);
  });

  it('never gives more than the light can paint', () => {
    for (let x = 0; x < sheets.east.to; x += 90)
      for (let y = 0; y < sheet.height; y += 90)
        expect(tilesUnder({ x, y }, 280).length).toBeLessThanOrEqual(mostTiles);
  });
});
