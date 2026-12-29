import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { inflateRawSync } from 'node:zlib';

import { describe, expect, it } from 'vitest';

import { openSea, sheet, sheets } from './sheet.ts';
import { decodeStrokes } from './strokes.ts';

const file = resolve(import.meta.dirname, '../../../public/blueprint/sea.strokes');

describe('the open sea at the left of a big screen (DEV-05)', () => {
  const packed = readFileSync(file);
  const { count, points } = decodeStrokes(inflateRawSync(packed));

  it('weighs almost nothing', () => {
    expect(packed.length).toBeLessThan(10_000);
    expect(count).toBeGreaterThan(500);
  });

  it('is at the left of the country and not over its land', () => {
    const across = points.filter((_, index) => index % 2 === 0);
    const down = points.filter((_, index) => index % 2 === 1);
    expect(Math.min(...across)).toBeGreaterThanOrEqual(openSea.from);
    expect(Math.max(...across)).toBeLessThan(sheets.home.to * 0.35);
    expect(Math.min(...down)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...down)).toBeLessThanOrEqual(sheet.height);
  });
});
