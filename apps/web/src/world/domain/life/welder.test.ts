import { describe, expect, it } from 'vitest';

import { arcIn } from './welder.ts';

const minute = Array.from({ length: 3600 }, (_, frame) => arcIn(frame / 60));

describe('who welds under the roof', () => {
  it('works more than he rests, and he also rests', () => {
    const lit = minute.filter((power) => power > 0.1).length / minute.length;
    expect(lit).toBeGreaterThan(0.45);
    expect(lit).toBeLessThan(0.75);
  });

  it('never burns more than it can, nor less than nothing', () => {
    expect(Math.max(...minute)).toBeLessThanOrEqual(1);
    expect(Math.min(...minute)).toBeGreaterThanOrEqual(0);
  });

  it('trembles, but does not blink as fast as to hurt', () => {
    // From dark to light and back, in one second: three at most, as the accessibility rules ask
    for (let start = 0; start + 60 < minute.length; start += 6) {
      const second = minute.slice(start, start + 60);
      const starts = second.filter(
        (power, frame) => power > 0.35 && (second[frame - 1] ?? 1) <= 0.35,
      );
      expect(starts.length).toBeLessThanOrEqual(3);
    }
  });
});
