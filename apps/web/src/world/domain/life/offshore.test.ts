import { buoysOnMap, fartherBuoys, groundArea, networksOnMap, offshore } from '@bpaz/map-data';
import { describe, expect, it } from 'vitest';

import { galleonTakes, isSeaFree, sailsAt } from './galleon.ts';
import { anyMoment, saysHelloBetween, shipAt, ships } from './offshore.ts';
import { appearances, needs, type OnTheWater, waterOf } from './sea-creatures.ts';
import { mooring, raceAmong } from './speedboat.ts';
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
/** The most that somebody has to wait for something, in seconds. */
const waits = (isFree: (now: number) => boolean) =>
  Math.max(
    ...each(60).map((start) => {
      let seconds = 0;
      while (!isFree(start * 7 + seconds) && seconds < 60) seconds += 0.5;
      return seconds;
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

  it('and who only comes when it is called finds its water free before long', () => {
    expect(waits((now) => raceAmong(boatsIn(now)) !== null)).toBeLessThan(12);
    expect(waits((now) => isSeaFree(boatsIn(now)))).toBeLessThan(20);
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
