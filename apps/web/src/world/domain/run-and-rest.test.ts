import { expect, test } from 'vitest';

import { runAndRest } from './run-and-rest.ts';

const laps = { lap: 20, speed: 2, start: 1, rest: 3 };

test('starts and ends each lap in the same place, standing still', () => {
  for (const time of [0, 1.5, 3, 14, 16.9]) {
    expect(runAndRest(time, laps)).toEqual({ distance: 0, effort: 0 });
  }
  expect(runAndRest(13.999, laps).distance).toBeCloseTo(laps.lap, 3);
});

test('never jumps: a moment later she is a little further', () => {
  const step = 0.01;
  for (let time = 0; time < 13.98; time += step) {
    const advance = runAndRest(time + step, laps).distance - runAndRest(time, laps).distance;
    expect(advance).toBeGreaterThanOrEqual(0);
    expect(advance).toBeLessThanOrEqual(laps.speed * step + 1e-6);
  }
});
