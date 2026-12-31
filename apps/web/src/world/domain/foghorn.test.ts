import { expect, it } from 'vitest';

import { speaksBetween } from './foghorn.ts';

/** How many times it speaks in five minutes. */
const timesWith = (mist: number) =>
  Array.from({ length: 5 * 60 * 30 }, (_, frame) =>
    speaksBetween(frame / 30, (frame + 1) / 30, mist),
  ).filter(Boolean).length;

it('the lighthouse speaks in the fog, now and then, and never when its light is seen (SND-14)', () => {
  expect(timesWith(0.7)).toBe(8);
  expect(timesWith(0.2)).toBe(0);
});
