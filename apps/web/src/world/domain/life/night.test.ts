import { placesOnMap } from '@bpaz/map-data';
import { describe, expect, it } from 'vitest';

import { add, lengthOf } from '../vector.ts';
import { hidingPlaces, lightsAt, nightTakes, riderAt, saucerAt, whoMayCome } from './night.ts';

const during = (seconds: number, step = 0.1) =>
  Array.from({ length: Math.ceil(seconds / step) }, (_, index) => index * step);

describe('the cow and the saucer', () => {
  it('takes the cow, and brings it back', () => {
    expect(saucerAt(0)?.cow).toBe(0);
    expect(saucerAt(9.9)?.cow).toBeGreaterThan(6);
    expect(saucerAt(16)?.cow).toBeNull();
    expect(saucerAt(nightTakes.saucer)?.cow).toBe(0);
    expect(saucerAt(nightTakes.saucer + 0.1)).toBeNull();
  });

  it('never moves the cow without its light', () => {
    const poses = during(nightTakes.saucer).map(saucerAt);
    const inTheDark = poses.filter((pose, index) => {
      const [now, before] = [pose?.cow ?? null, poses[index - 1]?.cow ?? null];
      const moves = now !== null && before !== null && Math.abs(now - before) > 0.05;
      return moves && (pose?.beam ?? 0) < 0.2;
    });
    expect(inTheDark).toEqual([]);
  });

  it('flies without jumps', () => {
    const way = during(nightTakes.saucer, 1 / 60).flatMap((seconds) => saucerAt(seconds)?.at ?? []);
    const steps = way.slice(1).map((at, index) => lengthOf(add(at, way[index] ?? at, -1)));
    expect(Math.max(...steps)).toBeLessThan(1.2);
  });
});

describe('a bike across the moon', () => {
  it('comes from one side, passes in front of it and leaves by the other', () => {
    expect(riderAt(0)?.across).toBeLessThan(-3);
    expect(Math.abs(riderAt(nightTakes.moon / 2)?.across ?? 9)).toBeLessThan(0.1);
    expect(Math.abs(riderAt(nightTakes.moon / 2)?.up ?? 9)).toBeLessThan(0.1);
    expect(riderAt(nightTakes.moon)?.across).toBeGreaterThan(3);
    expect(riderAt(nightTakes.moon + 0.1)).toBeNull();
  });
});

describe('the seven lights', () => {
  it('cross one after another, and never more than seven', () => {
    const together = during(nightTakes.lights, 0.5).map(
      (seconds) => lightsAt(seconds).filter((light) => light !== null).length,
    );
    expect(together[0]).toBe(1);
    expect(Math.max(...together)).toBe(7);
    expect(together.at(-1)).toBeLessThanOrEqual(1);
  });

  it('light up when they come, and go out before leaving', () => {
    expect(lightsAt(0)[0]?.shine).toBe(0);
    expect(lightsAt(12)[0]?.shine).toBe(1);
    const last = lightsAt(nightTakes.lights - 2.2).at(-1);
    expect(last?.shine).toBeLessThan(0.05);
  });
});

describe('who comes at night', () => {
  const clear = { night: 1, cloud: 0.1, rain: 0 };

  it('is nobody by day, nor when it rains', () => {
    expect(whoMayCome({ ...clear, night: 0.2 })).toEqual([]);
    expect(whoMayCome({ ...clear, rain: 0.8 })).toEqual([]);
  });

  it('needs a clear sky for what is in the sky', () => {
    expect(whoMayCome(clear)).toEqual(['saucer', 'moon', 'lights']);
    expect(whoMayCome({ ...clear, cloud: 0.9 })).toEqual(['lights']);
  });

  it('and the goblin never hides where Borja stands', () => {
    const { x, z } = placesOnMap.borja.wide;
    for (const [east, south] of hidingPlaces) {
      expect(Math.hypot(east - x, south - z)).toBeGreaterThan(3);
    }
  });
});
