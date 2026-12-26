import { describe, expect, it } from 'vitest';

import { drawingSeconds, strokeProgress } from './pen.ts';

describe('the hand that draws', () => {
  it('starts with an empty paper', () => {
    expect(strokeProgress(0, 0, 100, 300)).toBe(0);
  });

  it('finishes every stroke, even the longest of the last ones', () => {
    expect(strokeProgress(drawingSeconds, 99, 100, 5000)).toBe(1);
  });

  it('draws near the lighthouse before the horizon', () => {
    expect(strokeProgress(0.5, 2, 100, 300)).toBeGreaterThan(strokeProgress(0.5, 90, 100, 300));
  });
});
