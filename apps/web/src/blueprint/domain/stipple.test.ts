import { describe, expect, it } from 'vitest';

import type { Light } from './light.ts';
import { type Dot, dotsIn, worldAt } from './stipple.ts';

const light: Light = { source: { x: 100, y: 300 }, pool: { x: 700, y: 300 }, radius: 150 };
const screen = { width: 1200, height: 700 };
const paper = { x: 0, y: 0 };
const key = ({ x, y }: Dot) => `${x.toFixed(3)} ${y.toFixed(3)}`;

describe('the world comes out of the drawing dot by dot (WEB-04)', () => {
  it('has none at the lantern, more on the way and all of it in the circle', () => {
    const along = [110, 250, 400, 520, 700].map((x) => worldAt(light, { x, y: 300 }));
    expect(along[0]).toBeLessThan(0.02);
    expect(along).toEqual(along.toSorted((a, b) => a - b));
    expect(along.at(-1)).toBe(1);
  });

  it('comes apart at the sides, and out of the light there is only drawing', () => {
    expect(worldAt(light, { x: 700, y: 440 })).toBeLessThan(0.7);
    expect(worldAt(light, { x: 700, y: 480 })).toBe(0);
    expect(worldAt(light, { x: 300, y: 420 })).toBe(0);
    expect(worldAt(light, { x: 40, y: 300 })).toBe(0);
  });

  it('is round, also with the lantern next to the circle', () => {
    const close = { ...light, source: { x: 545, y: 300 } };
    for (const angle of [0.6, 1.2, 1.9, 2.4, 4, 5]) {
      const out = { x: 700 + Math.cos(angle) * 176, y: 300 + Math.sin(angle) * 176 };
      expect(worldAt(close, out)).toBe(0);
    }
  });

  it('leaves each dot where it is on the paper when the light moves', () => {
    const near = { ...light, pool: { x: 704, y: 303 } };
    const before = new Set([...dotsIn(light, paper, screen, 1)].map((dot) => key(dot)));
    const after = [...dotsIn(near, paper, screen, 1)].map((dot) => key(dot));
    const same = after.filter((dot) => before.has(dot));
    expect(same.length / after.length).toBeGreaterThan(0.9);
  });

  it('opens fewer while it is lit, and never too many for a frame', () => {
    const weak = [...dotsIn(light, paper, screen, 0.3)].length;
    const whole = [...dotsIn(light, paper, screen, 1)].length;
    expect(weak).toBeLessThan(whole / 2);
    expect(whole).toBeLessThan(5000);
  });
});
