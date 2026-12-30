import { readFileSync } from 'node:fs';
import path from 'node:path';

import { buoysOnMap, coastline, fartherBuoys, lighthouseRock } from '@bpaz/map-data';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { createRoute } from './route.ts';
import {
  type Appearance,
  appearances,
  dolphinsAt,
  isFree,
  nautilusAt,
  needs,
  nextToCome,
  octopusAt,
  type OnTheWater,
  waterOf,
  whaleAt,
  whenCalled,
} from './sea-creatures.ts';
import { sail } from './voyage.ts';

const every = (seconds: number, step = 0.1) =>
  Array.from({ length: Math.round(seconds / step) }, (_, index) => index * step);

/** The boats of the map, as they are published. */
const { boats } = z
  .object({ boats: z.array(z.object({ speed: z.number(), points: z.array(z.number()) })) })
  .parse(
    JSON.parse(
      readFileSync(path.join(import.meta.dirname, '../../../../public/world/routes.json'), 'utf8'),
    ),
  );
const fleet = boats.map(({ speed, points }, index) => {
  const way = createRoute(points, false);
  return { way, voyage: { length: way.length, speed }, start: way.length * index * 0.3 };
});
const boatsAt = (seconds: number): OnTheWater[] =>
  fleet.flatMap(({ way, voyage, start }) => {
    const metres = sail(start, voyage, seconds);
    return metres < way.length ? [way.at(metres)] : [];
  });

/** The shortest way between the water of somebody and some points, while it is there. */
function room(appearance: Appearance, points: readonly OnTheWater[]): number {
  const { reach, lasts } = needs[appearance.who];
  return Math.min(
    ...every(lasts, 0.5).flatMap((seconds) => {
      const water = waterOf(appearance, seconds);
      return points.map(({ x, z: south }) => Math.hypot(x - water.x, south - water.z) - reach);
    }),
  );
}

const nobody = () => false;
const all = () => true;
const isFarWest = ({ x }: OnTheWater) => x < -90;

describe('who lives in the sea (LIF-05)', () => {
  it.each(appearances)('$who at $x, $z: far from every buoy, also from the ones to come', (one) => {
    expect(room(one, [...buoysOnMap, ...fartherBuoys])).toBeGreaterThan(1);
  });

  it.each(appearances.filter(({ who }) => who !== 'nautilus'))(
    '$who at $x, $z: with water under it',
    (one) => {
      const shore = [...coastline.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map(([, x, south]) => ({
        x: Number(x),
        z: Number(south),
      }));
      expect(shore.length).toBeGreaterThan(100);
      expect(room(one, shore)).toBeGreaterThan(2);
      // The islet of the lighthouse is not in the line of the coast, and somebody jumped through it
      expect(room(one, [lighthouseRock])).toBeGreaterThan(lighthouseRock.radius + 0.5);
    },
  );

  it.each(appearances)('$who at $x, $z: gets its turn within ten minutes', (one) => {
    const turns = every(600, 5).filter((start) =>
      isFree(one, (seconds) => boatsAt(start + seconds)),
    );
    expect(turns.length).toBeGreaterThan(0);
  });

  it('and nobody comes up where a boat is going to be', () => {
    const nautilus = appearances.find(({ who }) => who === 'nautilus');
    if (!nautilus) throw new Error('There is no Nautilus');
    const inTheWay = waterOf(nautilus, 12);
    expect(isFree(nautilus, () => [])).toBe(true);
    expect(isFree(nautilus, (seconds) => (seconds > 10 ? [inTheWay] : []))).toBe(false);
  });
});

describe('how they come up', () => {
  it('the whale breathes three times and says goodbye with its tail', () => {
    const poses = every(needs.whale.lasts).map(whaleAt);
    const breaths = poses.filter((pose, index) => pose?.blow === 1 && poses[index - 1]?.blow !== 1);
    expect(breaths).toHaveLength(3);
    expect(poses.at(-1)?.tilt).toBeLessThan(-1);
    expect(whaleAt(needs.whale.lasts)).toBeNull();
  });

  it('its tail opens for who stays behind, instead of lying flat on the horizon', () => {
    const goodbye = whaleAt(needs.whale.lasts - 1.5);
    const seen = -Math.sin((goodbye?.tilt ?? 0) + (goodbye?.fluke ?? 0));
    expect(seen).toBeGreaterThan(0.8);
  });

  it('the dolphins come with their fins out, jump one after another, and one day they are gone', () => {
    const air = every(needs.dolphins.lasts).map(
      (seconds) => dolphinsAt(seconds).filter(({ isOut }) => isOut).length,
    );
    expect(air[0]).toBe(0);
    expect(Math.max(...air)).toBe(3);
    expect(air.at(-1)).toBe(0);
    // Before the first jump there is a fin on the water, and at both ends there is nothing
    expect(dolphinsAt(1.7)[0]?.y).toBeGreaterThan(-0.45);
    for (const seconds of [0, needs.dolphins.lasts]) {
      for (const { y } of dolphinsAt(seconds)) expect(y).toBeLessThan(-0.9);
    }
  });

  it('and they never go from one place to another without swimming there', () => {
    const frames = every(needs.dolphins.lasts, 1 / 60);
    for (const index of [0, 1, 2]) {
      const poses = frames.map((seconds) => dolphinsAt(seconds)[index]);
      for (const [frame, pose] of poses.slice(1).entries()) {
        const before = poses[frame];
        if (!pose || !before) throw new Error('One of them is missing');
        expect(Math.hypot(pose.ahead - before.ahead, pose.y - before.y)).toBeLessThan(0.16);
        expect(Math.abs(pose.tilt - before.tilt)).toBeLessThan(0.12);
        expect(Math.abs(pose.bend - before.bend)).toBeLessThan(0.25);
      }
    }
  });

  it('and leave foam where they go out and where they come in', () => {
    const [first] = dolphinsAt(2);
    const [last] = dolphinsAt(3.2);
    expect(first?.splash.strength).toBeGreaterThan(0.5);
    expect(last?.isOut).toBe(false);
    expect(last?.splash.strength).toBeGreaterThan(0.8);
    expect(last?.splash.ahead).toBeGreaterThan((first?.splash.ahead ?? 0) + 2);
    expect(dolphinsAt(needs.dolphins.lasts + 1).every(({ splash }) => splash.strength === 0)).toBe(
      true,
    );
  });

  it('the sea boils before the octopus comes up, and after it has gone', () => {
    expect(octopusAt(1.5)).toEqual({ y: -12, foam: expect.any(Number) });
    expect(octopusAt(1.5)?.foam).toBeGreaterThan(0.5);
    expect(octopusAt(12)?.y).toBeCloseTo(-0.7);
    expect(octopusAt(23)?.y).toBe(-12);
    expect(octopusAt(26)).toBeNull();
  });

  it.each(appearances)('$who has room for itself most of the time, at $x, $z', (one) => {
    const tries = every(900, 6);
    const free = tries.filter((from) => isFree(one, (seconds) => boatsAt(from + seconds)));
    // The Nautilus went along the way of the trawler, and it found room four times in a hundred
    expect(free.length / tries.length).toBeGreaterThan(0.5);
  });

  it('whoever is called comes to one of its own places', () => {
    for (const one of Object.values(whenCalled)) expect(appearances).toContainEqual(one);
  });

  it('the Nautilus comes out of the water, and goes under it at the end', () => {
    expect(nautilusAt(0)?.y).toBeLessThan(-2.5);
    expect(nautilusAt(15)?.isUp).toBe(true);
    expect(nautilusAt(needs.nautilus.lasts - 1)?.isUp).toBe(false);
    expect(nautilusAt(needs.nautilus.lasts + 1)).toBeNull();
  });
});

describe('who comes next', () => {
  it('is never the last one again, if there is anybody else', () => {
    for (const chance of every(1, 0.05)) {
      expect(nextToCome(appearances, all, 'whale', chance)?.who).not.toBe('whale');
    }
  });

  it('comes where somebody can see it, when it is possible', () => {
    const seen = nextToCome(appearances, isFarWest, null, 0.5);
    expect(seen?.x).toBeLessThan(-85);
    expect(nextToCome(appearances, nobody, null, 0.5)).not.toBeNull();
  });

  it('may be anybody, with the same chance', () => {
    const who = every(1, 0.01).map((chance) => nextToCome(appearances, all, null, chance)?.who);
    for (const one of ['whale', 'dolphins', 'octopus', 'nautilus']) {
      expect(who.filter((name) => name === one).length).toBeGreaterThan(20);
    }
  });

  it('is nobody when all the water is taken', () => {
    expect(nextToCome([], all, null, 0.3)).toBeNull();
  });
});
