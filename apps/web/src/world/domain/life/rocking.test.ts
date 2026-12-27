import { expect, it } from 'vitest';

import { leanAt, rockingLasts } from './rocking.ts';

it('rocks to both sides, less each time, and ends as it was (LIF-06)', () => {
  const leans = Array.from({ length: rockingLasts * 60 }, (_, frame) => leanAt(frame / 60));
  expect(Math.max(...leans)).toBeGreaterThan(0.05);
  expect(Math.min(...leans)).toBeLessThan(-0.04);
  const late = leans.slice(5 * 60).map((lean) => Math.abs(lean));
  expect(Math.max(...late)).toBeLessThan(0.01);
  expect(leanAt(0)).toBe(0);
  expect(Math.abs(leanAt(rockingLasts))).toBeLessThan(1e-6);
});
