import { describe, expect, it } from 'vitest';

import { toldAfter, wordsOf } from './telling.ts';

describe('how Jen tells an answer', () => {
  it('tells all of it, and never more than there is', () => {
    let told = 0;
    for (let frame = 0; frame < 60 * 8; frame++) told = toldAfter(told, 600, 1 / 60);
    expect(told).toBe(600);
  });

  it('never goes back, and goes faster when there is more waiting', () => {
    expect(toldAfter(50, 60, 0.1)).toBeGreaterThan(50);
    const [little, much] = [toldAfter(0, 40, 0.1), toldAfter(0, 900, 0.1)];
    expect(much).toBeGreaterThan(little);
  });

  it('keeps every letter and every space', () => {
    const text = 'Una pega,  dos\npegas y un faro.';
    expect(
      wordsOf(text)
        .map(({ word }) => word)
        .join(''),
    ).toBe(text);
  });
});
