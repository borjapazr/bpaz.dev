import { expect, test } from 'vitest';

import { createBus } from './bus.ts';

test('the bus stops at every stop, in order, and never jumps', () => {
  const stops = [20, 60, 90];
  const bus = createBus(120, stops);
  const visited: number[] = [];
  let before = bus.metres;
  let still = 0;
  for (let frame = 0; frame < 60 * 90; frame++) {
    bus.ride(1 / 60);
    const step = (bus.metres - before + 120) % 120;
    expect(step).toBeLessThan(0.1);
    still = step === 0 ? still + 1 : 0;
    if (still === 60) visited.push(bus.metres);
    before = bus.metres;
  }
  expect(visited.slice(0, 4)).toEqual([20, 60, 90, 20]);
});
