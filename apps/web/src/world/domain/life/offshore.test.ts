import { readFileSync } from 'node:fs';
import path from 'node:path';

import { buoysOnMap, fartherBuoys, groundArea, offshore } from '@bpaz/map-data';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { galleonTakes, sailsAt } from './galleon.ts';
import { shipAt, ships } from './offshore.ts';
import { createRoute } from './route.ts';
import { appearances, needs, type OnTheWater, waterOf } from './sea-creatures.ts';

const file = path.join(import.meta.dirname, '../../../../public/world/routes.json');
const { boats } = z
  .object({ boats: z.array(z.object({ points: z.array(z.number()) })) })
  .parse(JSON.parse(readFileSync(file, 'utf8')));

const each = (count: number) => Array.from({ length: count }, (_, index) => index);
const nearest = (one: OnTheWater, water: readonly OnTheWater[]) =>
  Math.min(...water.map(({ x, z: south }) => Math.hypot(x - one.x, south - one.z)));
/** The ones that are too close to some water, by their place in the list. */
const tooClose = (water: readonly OnTheWater[], room: number) =>
  offshore.flatMap((one, index) =>
    nearest(one, water) < room ? [`${index} ${one.kind}: ${nearest(one, water).toFixed(1)}`] : [],
  );

describe('who works on the open sea (LIF-11)', () => {
  it('leaves room for the buoys, also for the ones that nobody has written yet', () => {
    expect(tooClose([...buoysOnMap, ...fartherBuoys], 8)).toEqual([]);
  });

  it('is out of the way of the boats that come and go', () => {
    const water = boats.flatMap(({ points }) => {
      const way = createRoute(points, false);
      return each(Math.floor(way.length)).map((metres) => way.at(metres));
    });
    expect(tooClose(water, 6)).toEqual([]);
  });

  it('lets a galleon go by', () => {
    const water = each(galleonTakes * 4).map((quarter) => sailsAt(quarter / 4));
    expect(tooClose(water, 7)).toEqual([]);
  });

  it('is not over who comes up from under the water', () => {
    const inTheWay = appearances.flatMap((one) => {
      const { reach, lasts } = needs[one.who];
      const water = each(lasts * 2).map((half) => waterOf(one, half / 2));
      return tooClose(water, reach + 3).map((who) => `${one.who}: ${who}`);
    });
    expect(inTheWay).toEqual([]);
  });

  it('is at sea, and nobody is on top of anybody', () => {
    for (const [index, one] of offshore.entries()) {
      expect(
        nearest(
          one,
          offshore.filter((_, other) => other !== index),
        ),
      ).toBeGreaterThan(6);
    }
    // The ground of the map ends before, on both sides
    const { west, north } = groundArea;
    expect(offshore.filter(({ x, z: south }) => x > west - 8 && south > north - 8)).toEqual([]);
  });
});

describe('the ships of the horizon (LIF-11)', () => {
  it.each(['cruise', 'freighter'] as const)(
    'go along it and come back, looking where they go: %s',
    (name) => {
      const { from, to, speed, begins } = ships[name];
      const start = shipAt(name, 0);
      expect(shipAt(name, 10).x).toBeGreaterThan(start.x);
      const later = (to - from - begins) / speed + 20;
      expect(shipAt(name, later).turn).toBe(Math.PI);
      expect(shipAt(name, later + 10).x).toBeLessThan(shipAt(name, later).x);
    },
  );

  it('keep far from everything, and from each other', () => {
    for (const second of each(1800)) {
      const [cruise, freighter] = [shipAt('cruise', second), shipAt('freighter', second)];
      expect(nearest(cruise, offshore)).toBeGreaterThan(60);
      expect(nearest(freighter, offshore)).toBeGreaterThan(60);
      expect(nearest(cruise, [freighter])).toBeGreaterThan(60);
    }
  });
});
