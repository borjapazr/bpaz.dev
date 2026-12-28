import { describe, expect, it } from 'vitest';

import { flightFrom } from './flight.ts';

describe('the flight of the magpie', () => {
  it('leaves from where she was and ends where she has to be', () => {
    const { steps, lasts } = flightFrom({ x: 640, y: 210 }) ?? { steps: [], lasts: 0 };
    expect(steps[0]).toMatchObject({ x: 640, y: 210 });
    const last = steps.at(-1) ?? { x: 9, y: 9 };
    expect(Math.hypot(last.x, last.y)).toBeLessThan(0.001);
    expect(lasts).toBeLessThan(1300);
  });

  it('goes in an arc, over the straight line', () => {
    const { steps } = flightFrom({ x: -500, y: -200 }) ?? { steps: [] };
    const over = steps.map(({ x, y }) => (x / -500) * -200 - y);
    expect(Math.max(...over)).toBeGreaterThan(60);
    expect(Math.min(...over)).toBeGreaterThan(-0.001);
  });

  it('does not open the wings for a step', () => {
    expect(flightFrom({ x: 6, y: -10 })).toBeNull();
  });
});
