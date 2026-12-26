import { describe, expect, it } from 'vitest';

import { decodeStrokes } from './strokes.ts';

function encode(...values: number[]): Uint8Array {
  return Uint8Array.from(
    values.flatMap((value) => {
      let left = value < 0 ? -value * 2 - 1 : value * 2;
      const bytes: number[] = [];
      do {
        bytes.push((left & 0x7f) | (left > 0x7f ? 0x80 : 0));
        left >>>= 7;
      } while (left > 0);
      return bytes;
    }),
  );
}

describe('strokes of the drawing', () => {
  it('rebuilds each stroke from the differences between points', () => {
    // Two points at (100, 50) and (103, 54); then a second stroke that starts from there
    const strokes = decodeStrokes(encode(2, 5, 200, 100, 6, 8, 1, 0, -20, 0));
    expect(strokes.count).toBe(2);
    expect([...strokes.points]).toEqual([100, 50, 103, 54, 93, 54]);
    expect(strokes.length[0]).toBe(5);
    expect(strokes.darkness[0]).toBe(5);
  });

  it('refuses a damaged file instead of drawing noise', () => {
    expect(() => decodeStrokes(encode(2, 40, 1, 1, 1, 1))).toThrow('Damaged');
  });
});
