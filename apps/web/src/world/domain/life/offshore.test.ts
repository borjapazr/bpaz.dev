import { buoysOnMap, fartherBuoys, groundArea, networksOnMap, offshore } from '@bpaz/map-data';
import { describe, expect, it } from 'vitest';

import { sailed } from './fleet.ts';
import { galleonTakes, isSeaFree, sailing, sailsAt } from './galleon.ts';
import { anyMoment, saysHelloBetween, shipAt, ships } from './offshore.ts';
import {
  appearances,
  bodies,
  isFree,
  nautilusAt,
  needs,
  octopusAt,
  type OnTheWater,
  waterOf,
  type WhoIsIn,
  yieldsTo,
} from './sea-creatures.ts';
import { createRace, leavesAmong, mooring, type Race, racing } from './speedboat.ts';
import { createVoyage, roundOf, travellersOf, type Voyage } from './voyage.ts';

const each = (count: number) => Array.from({ length: count }, (_, index) => index);
const nearest = (one: OnTheWater, water: readonly OnTheWater[]) =>
  Math.min(...water.map(({ x, z: south }) => Math.hypot(x - one.x, south - one.z)));

/** Everybody who works on the open sea, with the water that they use: a point if they stay there, and if not their round. */
const workers = offshore.map((one, index) => {
  const way = roundOf(one);
  const voyage = way && one.sails ? createVoyage(way, one.sails.speed) : null;
  const water: readonly OnTheWater[] = way
    ? each(Math.ceil(way.length)).map((metres) => way.at(metres))
    : [one];
  return { name: `${index} ${one.kind}`, one, voyage, water };
});
/** The ones that are too close to some water. */
const tooClose = (water: readonly OnTheWater[], room: number) =>
  workers.flatMap(({ name, water: own }) => {
    const away = Math.min(...own.map((spot) => nearest(spot, water)));
    return away < room ? [`${name}: ${away.toFixed(1)}`] : [];
  });

const travellers = travellersOf();

describe('who works on the open sea (LIF-11)', () => {
  it('leaves room for the buoys, also for the ones that nobody has written yet', () => {
    expect(tooClose([...buoysOnMap, ...fartherBuoys], 7)).toEqual([]);
  });

  it('is out of the way of the boats that come and go', () => {
    const water = travellers.flatMap(({ voyage: { way } }) =>
      each(Math.floor(way.length)).map((metres) => way.at(metres)),
    );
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

  it('is at sea', () => {
    // The ground of the map ends before, on both sides
    const { west, north } = groundArea;
    const ashore = workers.filter(({ water }) =>
      water.some(({ x, z: south }) => x > west - 6 && south > north - 6),
    );
    expect(ashore.map(({ name }) => name)).toEqual([]);
  });
});

/** Where the ones that come and go will be, from a moment on. */
const boatsIn = (now: number) => (seconds: number) =>
  travellers.map(({ voyage, ahead }) => voyage.at(now + ahead + seconds));

/** As near as two of them may be, from middle to middle, looked at more often than the rule does. */
const nearestTo = (race: Race, others: WhoIsIn) =>
  Math.min(
    ...each(race.takes * 10).map((tenth) => {
      const here = race.at(tenth / 10);
      return Math.min(
        ...others(tenth / 10).map(
          ({ x, z: south, wide = 1.3 }) => Math.hypot(here.x - x, here.z - south) - wide,
        ),
      );
    }),
  );

describe('at sea nobody goes over anybody (LIF-21)', () => {
  /** From its middle to its bow, with some water in front. */
  const half = 3.4;
  const everybody: readonly {
    name: string;
    stays?: boolean;
    at: (seconds: number) => OnTheWater;
  }[] = [
    ...travellers.map(({ kind, voyage, ahead }, index) => ({
      name: `${kind} ${index}`,
      at: (seconds: number) => voyage.at(seconds + ahead),
    })),
    ...workers.map(
      ({ name, one, voyage }: { name: string; one: OnTheWater; voyage: Voyage | null }) => ({
        name,
        stays: !voyage,
        at: (seconds: number) => voyage?.at(seconds) ?? one,
      }),
    ),
    { name: 'the speedboat, moored', stays: true, at: () => mooring },
    ...Object.entries(networksOnMap).map(([name, { x, z }]) => ({
      name,
      stays: true,
      at: () => ({ x, z }),
    })),
    ...[...buoysOnMap, ...fartherBuoys].map((buoy, index) => ({
      name: `buoy ${index}`,
      stays: true,
      at: () => buoy,
    })),
  ];

  it('in ten minutes of anybody', () => {
    const over = new Set<string>();
    for (const second of each(1200).map((one) => one / 2)) {
      const now = everybody.map(({ name, stays, at }) => {
        const { x, z } = at(second);
        return { name, stays, x, z };
      });
      for (const [index, one] of now.entries())
        for (const other of now.slice(index + 1)) {
          if (one.stays && other.stays) continue;
          // Who is moored has its side to the way, and not its bow
          const room = /moored/.test(one.name + other.name) ? 2 : half * 1.5;
          if (Math.hypot(one.x - other.x, one.z - other.z) < room)
            over.add(`${one.name} and ${other.name} at ${second}`);
        }
    }
    expect([...over].slice(0, 5)).toEqual([]);
  });

  it('and the speedboat leaves when it is pressed: the fleet makes room (LIF-22)', () => {
    for (const press of each(300)) {
      const fleetIn = boatsIn(press * 11.3);
      const { race, haste } = leavesAmong(fleetIn);
      const among = (seconds: number) => fleetIn(sailed(haste, seconds));
      expect(nearestTo(race, among), `pressed at ${press * 11.3}`).toBeGreaterThan(1.2);
    }
  });

  it('that hurries, or lets it go by, with no jumps, and then goes on at its own pace', () => {
    for (const pace of [0.25, 0.5, 1.6, 2]) {
      const haste = { pace, lasts: 6 };
      const went = each(100).map(
        (tenth) => sailed(haste, (tenth + 1) / 10) - sailed(haste, tenth / 10),
      );
      for (const [index, now] of went.entries()) {
        expect(Math.abs(now - (went[index - 1] ?? 0.1))).toBeLessThan(0.011);
        expect(now).toBeGreaterThan(0);
      }
      expect(went.at(-1)).toBeCloseTo(0.1);
      expect(went[30]).toBeCloseTo(pace / 10);
    }
    expect(sailed({ pace: 1, lasts: 0 }, 7)).toBe(7);
  });

  it.each(appearances)('$who at $x, $z goes under before the speedboat is over it', (one) => {
    const { who } = one;
    const { lasts } = needs[who];
    for (const since of each(lasts * 2).map((step) => step / 2)) {
      const race = createRace(16);
      const skips = yieldsTo(racing(race, 0), one, since);
      for (const tenth of each(race.takes * 10)) {
        const seconds = tenth / 10;
        if (since + skips + seconds > lasts) break;
        const [here, water] = [race.at(seconds), waterOf(one, since + seconds)];
        if (Math.hypot(here.x - water.x, here.z - water.z) > bodies[who] + 1.3) continue;
        const pose =
          who === 'octopus'
            ? octopusAt(since + skips + seconds)
            : nautilusAt(since + seconds, skips);
        expect(
          pose?.y ?? -9,
          `${since} seconds after it came up, ${seconds} after the press`,
        ).toBeLessThan(-1.5);
      }
    }
  });

  it('and who goes under does it from as high as it was', () => {
    const [octopus, nautilus] = [appearances[7], appearances.at(-1)];
    if (octopus?.who !== 'octopus' || nautilus?.who !== 'nautilus') throw new Error('Not them');
    for (const since of each(40).map((step) => step / 2)) {
      const race = racing(createRace(16), 0);
      const deep = octopusAt(since + yieldsTo(race, octopus, since))?.y ?? 0;
      expect(Math.abs(deep - (octopusAt(since)?.y ?? 0))).toBeLessThan(0.1);
      const [now, then] = [nautilusAt(since), nautilusAt(since, yieldsTo(race, nautilus, since))];
      expect(Math.abs((then?.y ?? 0) - (now?.y ?? 0))).toBeLessThan(0.1);
      expect([then?.x, then?.z]).toEqual([now?.x, now?.z]);
    }
  });

  it('nobody comes up in front of it', () => {
    const race = createRace(16);
    const nautilus = appearances.filter(({ who }) => who === 'nautilus');
    expect(nautilus.map((one) => isFree(one, racing(race, 0)))).toEqual([false]);
    expect(nautilus.map((one) => isFree(one, racing(race, race.takes)))).toEqual([true]);
  });

  it('and the galleon comes out when it is pressed: nobody is ever in its way (LIF-22)', () => {
    // Two hours of boats, and the speedboat at any moment of its race
    expect(each(1000).every((press) => isSeaFree(boatsIn(press * 7.3)))).toBe(true);
    expect(each(22).every((since) => isSeaFree(racing(createRace(16), since)))).toBe(true);
  });

  it('and the speedboat keeps clear of it', () => {
    const tooNear = each(galleonTakes * 2)
      .map((step) => step / 2)
      .filter((since) => {
        const others = sailing(since);
        return nearestTo(leavesAmong(() => [], others).race, others) < 1.2;
      });
    // One second, with the camera looking through the coin and the ship on its way out of the cave
    expect(tooNear).toEqual([7.5, 8]);
  });
});

describe('the ships of the horizon (LIF-11)', () => {
  const names = ['cruise', 'freighter'] as const;

  it.each(names)('come up from under it, go along it and go down on the other side: %s', (name) => {
    const { from, to, speed } = ships[name];
    const all = each(((to - from) / speed) * 2).map((half) => shipAt(name, half / 2));
    const [first, last] = [all[0], all.at(-2)];
    expect(first?.y).toBeLessThan(-7);
    expect(last?.y).toBeLessThan(-7);
    expect(Math.max(...all.map((ship) => ship?.y ?? -9))).toBeCloseTo(0);
    const ahead = all.flatMap((ship, index) => {
      const next = all[index + 1];
      return ship && next ? [(next.x - ship.x) * Math.cos(ship.turn)] : [];
    });
    expect(ahead.length).toBeGreaterThan(100);
    expect(Math.min(...ahead)).toBeGreaterThan(0);
  });

  it('are not always there, and nobody knows when they come', () => {
    const hour = each(3600);
    const seen = names.map((name) => hour.filter((second) => shipAt(name, second)).length / 3600);
    expect(seen[0]).toBeGreaterThan(0.3);
    expect(seen[0]).toBeLessThan(0.65);
    expect(seen[1]).toBeGreaterThan(0.7);
    const visits = each(100).map((visit) => shipAt('cruise', anyMoment(visit / 100)) !== null);
    expect(visits.filter(Boolean).length).toBeGreaterThan(25);
    expect(visits.filter(Boolean).length).toBeLessThan(75);
  });

  it('the cruise ship says hello once each time that it goes by', () => {
    const hour = each(3600 * 4).map((quarter) => shipAt('cruise', quarter / 4));
    const hellos = hour.filter((ship, index) => saysHelloBetween(hour[index - 1] ?? null, ship));
    const trips = hour.filter((ship, index) => ship && !hour[index - 1]);
    expect(Math.abs(hellos.length - trips.length)).toBeLessThanOrEqual(1);
    expect(hellos.length).toBeLessThan(10);
  });

  it('keep far from everything, and from each other', () => {
    const water = workers.flatMap((worker) => worker.water);
    let [fromWorkers, fromEachOther] = [Infinity, Infinity];
    for (const second of each(3600)) {
      const [cruise, freighter] = names.map((name) => shipAt(name, second));
      for (const ship of [cruise, freighter])
        if (ship) fromWorkers = Math.min(fromWorkers, nearest(ship, water));
      if (cruise && freighter)
        fromEachOther = Math.min(fromEachOther, nearest(cruise, [freighter]));
    }
    expect(fromWorkers).toBeGreaterThan(50);
    expect(fromEachOther).toBeGreaterThan(60);
  });
});
