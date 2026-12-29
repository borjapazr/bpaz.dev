import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { type Doing, figureAt, kinds } from './crowd.ts';
import { isFiesta, spotlightAt } from './fiesta.ts';
import { gathering, isThere } from './gathering.ts';
import { createRoute } from './route.ts';

const seconds = Array.from({ length: 400 }, (_, step) => step / 10);
const everything = [
  ...new Set<Doing>([...gathering.map(([, , doing]) => doing), 'walks', 'surfs']),
];
const day = (year: number, month: number, date: number) =>
  Date.UTC(year, month - 1, date) / 86_400_000;

describe('the crowd', () => {
  it.each(everything)('has two arms and two legs in every moment: %s', (doing) => {
    for (const second of seconds) {
      const { left, right, legs = [], lean, up, yaw } = figureAt(doing, second, 0.4);
      expect([...left, ...right, ...legs, lean, up, yaw].every(Number.isFinite)).toBe(true);
      // An elbow only bends one way
      expect(Math.min(left[2], right[2])).toBeGreaterThanOrEqual(0);
    }
  });

  it('is not made of the same person', () => {
    expect(new Set(gathering.map(([, kind]) => kind)).size).toBe(kinds.length);
  });

  it('does not stand on top of anybody', () => {
    for (const [index, [, , , x, y, south]] of gathering.entries()) {
      const nearest = Math.min(
        ...gathering
          .filter((_, other) => other !== index)
          .map(([, , , a, b, c]) => Math.hypot(x - a, y - b, south - c)),
      );
      expect(nearest).toBeGreaterThan(0.22);
    }
  });

  it('waits on the pavement, and not where cars go by', () => {
    const lane = z.object({ points: z.array(z.number()) });
    const { cars, bus, trucks, van } = z
      .object({ cars: z.array(lane), bus: lane, trucks: lane, van: lane })
      .parse(
        JSON.parse(
          readFileSync(new URL('../../../../public/world/routes.json', import.meta.url), 'utf8'),
        ),
      );
    const wheels = [...cars, bus, trucks, van].flatMap(({ points }) => {
      const way = createRoute(points, true);
      return Array.from({ length: Math.ceil(way.length * 4) }, (_, step) => way.at(step / 4));
    });
    const onTheRoad = gathering.filter(([, , , x, , south]) =>
      wheels.some((wheel) => Math.hypot(wheel.x - x, wheel.z - south) < 0.62),
    );
    expect(onTheRoad).toEqual([]);
  });

  it('goes home when it rains, but not the ones under a roof', () => {
    const wet = { night: 0, rain: 1, isPlaying: false };
    expect(isThere('square', 0, wet)).toBe(false);
    expect(isThere('furancho', 0, wet)).toBe(true);
    expect(isThere('band', 0, wet)).toBe(false);
  });
});

describe('the fiesta', () => {
  it('is every night of the summer, from half past nine to three', () => {
    const tuesday = day(2026, 8, 11);
    expect(isFiesta(21, tuesday)).toBe(false);
    expect(isFiesta(22, tuesday)).toBe(true);
    expect(isFiesta(2, tuesday)).toBe(true);
    expect(isFiesta(4, tuesday)).toBe(false);
  });

  it('is only on Saturdays the rest of the year, and it is still Saturday at two', () => {
    expect(isFiesta(23, day(2026, 11, 14))).toBe(true);
    expect(isFiesta(2, day(2026, 11, 15))).toBe(true);
    expect(isFiesta(23, day(2026, 11, 15))).toBe(false);
  });

  it('has lights that breathe and never blink: less than three times in a second', () => {
    for (const lamp of [0, 3, 7]) {
      const power = seconds.map((second) => spotlightAt(lamp, second).power);
      const jumps = power.slice(1).map((now, index) => Math.abs(now - (power[index] ?? now)));
      expect(Math.max(...jumps)).toBeLessThan(0.12);
    }
  });
});
