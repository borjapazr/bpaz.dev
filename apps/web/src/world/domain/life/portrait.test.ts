import { secretViews } from '@bpaz/map-data';
import { describe, expect, it } from 'vitest';

import { lightsAt, riderAt, saucerAt } from './night.ts';
import { portraitOf } from './portrait.ts';
import {
  dolphinsAt,
  nautilusAt,
  octopusAt,
  waterOf,
  whaleAt,
  whenCalled,
} from './sea-creatures.ts';

describe('who has been called, when nothing moves (LIF-24)', () => {
  it('is a whale that breathes, with its back out', () => {
    const pose = whaleAt(portraitOf('whale'));
    expect(pose?.blow).toBeGreaterThan(0.9);
    expect(pose?.y).toBeGreaterThan(-0.4);
  });

  it('is more than one dolphin in the air, where they are looked for', () => {
    const seconds = portraitOf('dolphins');
    expect(dolphinsAt(seconds).filter(({ isOut }) => isOut).length).toBeGreaterThan(1);
    const [at, view] = [waterOf(whenCalled.dolphins, seconds), secretViews.dolphins.wide];
    expect(Math.hypot(at.x - view.x, at.z - view.z)).toBeLessThan(3);
  });

  it('is an octopus that has come all the way up', () => {
    expect(octopusAt(portraitOf('octopus'))?.y).toBeCloseTo(-0.7);
  });

  it('is the Nautilus where it is looked for', () => {
    const { x, z } = secretViews.nautilus.wide;
    const pose = nautilusAt(portraitOf('nautilus'));
    expect(pose?.isUp).toBe(true);
    expect(Math.hypot((pose?.x ?? 0) - x, (pose?.z ?? 0) - z)).toBeLessThan(3);
  });

  it('is a cow on its way up in the light, a bike in front of the moon and all of the lights', () => {
    const saucer = saucerAt(portraitOf('saucer'));
    expect(saucer?.beam).toBeGreaterThan(0.9);
    expect(saucer?.cow).toBeGreaterThan(1);
    expect(Math.abs(riderAt(portraitOf('moon'))?.across ?? 9)).toBeLessThan(0.2);
    expect(lightsAt(portraitOf('lights'))).not.toContain(null);
  });
});
