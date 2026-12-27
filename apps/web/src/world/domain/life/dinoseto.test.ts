import { expect, it } from 'vitest';

import { dinosetoAt, dinosetoTakes, roarsAt } from './dinoseto.ts';

const step = 1 / 60;
const scene = Array.from({ length: Math.floor(dinosetoTakes / step) }, (_, frame) => frame * step);

it('is a hedge before and after', () => {
  for (const seconds of [-1, dinosetoTakes, 99, Infinity]) {
    expect(Object.values(dinosetoAt(seconds))).toEqual([0, 0, 0, 0, 0]);
  }
});

it('looks at whoever has woken it up before it opens its mouth', () => {
  expect(dinosetoAt(roarsAt - 0.2).attention).toBeGreaterThan(0.95);
  expect(dinosetoAt(roarsAt - 0.2).jaw).toBeLessThan(0.2);
  expect(dinosetoAt(roarsAt + 0.8).jaw).toBeGreaterThan(0.75);
});

it('moves softly, also when it roars', () => {
  for (const seconds of scene) {
    const [now, next] = [dinosetoAt(seconds), dinosetoAt(seconds + step)];
    expect(Math.abs(next.attention - now.attention)).toBeLessThan(0.05);
    expect(Math.abs(next.rears - now.rears)).toBeLessThan(0.15);
  }
});
