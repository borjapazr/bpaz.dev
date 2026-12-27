import { expect, it } from 'vitest';

import { fighterAt, kickAt, kickTakes } from './crane.ts';
import { legsOf } from './pose.ts';

const kneeUp = 1;

it('stands on one leg while nobody touches him', () => {
  for (const seconds of [0, 3, 50]) {
    const { pose, up } = fighterAt(Infinity, seconds);
    const [left, , right] = legsOf(pose);
    expect(up).toBe(0);
    expect(left).toBeGreaterThan(kneeUp);
    expect(right).toBeLessThan(0.2);
  }
});

it('changes legs in the air: that is the whole secret', () => {
  const { pose, up } = fighterAt(kickAt + 0.2, 0);
  const [left, , right] = legsOf(pose);
  expect(up).toBeGreaterThan(0.3);
  expect(right).toBeGreaterThan(kneeUp);
  expect(left).toBeLessThan(0.3);
});

it('ends where he started', () => {
  const end = fighterAt(kickTakes - 0.001, 0);
  expect(end.up).toBe(0);
  expect(legsOf(end.pose)[0]).toBeCloseTo(legsOf(fighterAt(Infinity, 0).pose)[0], 1);
});
