import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { createRoadTraffic, letsPass, type Vehicle } from './road-traffic.ts';
import { bodies } from './streets.ts';
import { eightyEight, hasCrossed, tractorAt, waitHere } from './tractor.ts';

const lane = z.object({ points: z.array(z.number()) });
const roads = z
  .object({
    cars: z.array(lane.extend({ many: z.number(), speed: z.number() })),
    bus: lane.extend({ stops: z.array(z.number()) }),
    trucks: lane,
    van: lane,
  })
  .parse(
    JSON.parse(
      readFileSync(path.join(import.meta.dirname, '../../../../public/world/routes.json'), 'utf8'),
    ),
  );

interface Box {
  readonly x: number;
  readonly z: number;
  /** Towards where it goes, and its right. */
  readonly axes: readonly (readonly [number, number])[];
  readonly sizes: readonly [long: number, wide: number];
}
/** Where one of them is, with its corners. */
function boxOf({ kind, way, metres, aside }: Vehicle): Box {
  const { x, z: south, turn } = way.at(metres);
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  const { long, wide } = bodies[kind];
  return {
    x: x + sin * aside,
    z: south + cos * aside,
    axes: [
      [cos, -sin],
      [sin, cos],
    ],
    sizes: [long, wide],
  };
}
/** How much one of them is inside another one, in metres. */
function insideOf(one: Box, other: Box): number {
  const [dx, dz] = [other.x - one.x, other.z - one.z];
  const gaps = [...one.axes, ...other.axes].map(([east, south]) => {
    const reach = (box: Box) =>
      box.sizes.reduce((sum, size, index) => {
        const [x = 0, along = 0] = box.axes[index] ?? [];
        return sum + size * Math.abs(x * east + along * south);
      }, 0);
    return reach(one) + reach(other) - Math.abs(dx * east + dz * south);
  });
  return Math.max(0, Math.min(...gaps));
}

/** Two of them farther than this, from middle to middle, cannot touch. */
const apart = 2.1;

// It drives as fast as the computer can, and the one of CI is ten times slower on a bad day. The limit is for who hangs
describe('the traffic of the map (LIF-20)', { timeout: 30_000 }, () => {
  // Hours were driven to find the jams. These minutes have each one of their crossings
  const minutes = 4;

  // One of each four times that somebody looked at a crossing there was a car inside another one
  it.each([20, 27])('nobody goes through anybody, at %i pictures a second', (pace) => {
    const traffic = createRoadTraffic(roads);
    const { vehicles } = traffic;
    let [deepest, touching] = [0, 0];
    for (let frame = 0; frame < minutes * 60 * pace; frame++) {
      traffic.ride(1 / pace);
      if (frame % 4 > 0) continue;
      // From one side of the map to the other, each one only with the next ones: with everybody it was a million times
      const boxes = vehicles.map(boxOf).toSorted((one, other) => one.x - other.x);
      for (const [index, one] of boxes.entries()) {
        for (let next = index + 1; next < boxes.length; next++) {
          const other = boxes[next];
          if (!other || other.x - one.x > apart) break;
          if (Math.hypot(one.x - other.x, one.z - other.z) > apart) continue;
          const inside = insideOf(one, other);
          deepest = Math.max(deepest, inside);
          if (inside > 0.05) touching += 1;
        }
      }
    }
    // A corner that brushes another one in a bend, for less than a second of each hundred
    expect(deepest).toBeLessThan(0.18);
    expect(touching / (minutes * 60 * (pace / 4))).toBeLessThan(0.01);
  });

  it('and everybody goes on: nobody is left waiting', () => {
    const traffic = createRoadTraffic(roads);
    const { vehicles } = traffic;
    const still = vehicles.map(() => 0);
    const gone = vehicles.map(() => 0);
    // Written down, and asked once in the end: asking for each one in each picture took longer than driving
    let longest = 0;
    for (let frame = 0; frame < minutes * 60 * 20; frame++) {
      const before = vehicles.map(({ metres }) => metres);
      traffic.ride(1 / 20);
      for (const [index, { metres, way }] of vehicles.entries()) {
        const went = (metres - (before[index] ?? 0) + way.length) % way.length;
        // Whoever goes back for another one to pass has not gone round
        gone[index] = (gone[index] ?? 0) + (went < 1 ? went : 0);
        const waits = went > 0 && went < 1 ? 0 : (still[index] ?? 0) + 1 / 20;
        still[index] = waits;
        longest = Math.max(longest, waits);
      }
    }
    expect(longest).toBeLessThan(180);
    const pace = gone.reduce((sum, metres) => sum + metres, 0) / gone.length / (minutes * 60);
    expect(pace).toBeGreaterThan(1.7);
    expect(Math.min(...gone)).toBeGreaterThan(minutes * 60 * 0.7);
  });

  it('stops for whoever is on the road', () => {
    const traffic = createRoadTraffic(roads);
    const { vehicles } = traffic;
    let nearest = Infinity;
    for (let frame = 0; frame < 30 * 60; frame++) {
      traffic.ride(1 / 30, [waitHere]);
      for (const { kind, way, metres } of vehicles) {
        const nose = way.at(metres + bodies[kind].long);
        nearest = Math.min(nearest, Math.hypot(nose.x - waitHere.x, nose.z - waitHere.z));
      }
    }
    expect(nearest).toBeGreaterThan(0.3);
  });

  it('the tractor leaves when it is pressed, and goes through nobody (LIF-22)', () => {
    const traffic = createRoadTraffic(roads);
    /** From its middle to its nose, and to its wheel. */
    const [long, wide] = [0.92, 0.51];
    const touched: string[] = [];
    let nearest = Infinity;
    for (let press = 0; press < 120; press++) {
      for (let frame = 0; frame < 7 * 10; frame++) traffic.ride(1 / 10);
      for (let seconds = 0; seconds < eightyEight; seconds += 1 / 20) {
        traffic.ride(1 / 20, seconds < hasCrossed ? [waitHere] : []);
        const { x, z: south, turn, metres } = tractorAt(seconds);
        if (metres === 0) continue;
        const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
        const tractor: Box = {
          x,
          z: south,
          axes: [
            [cos, -sin],
            [sin, cos],
          ],
          sizes: [long, wide],
        };
        for (const one of traffic.vehicles) {
          const { x: east, z: other } = boxOf(one);
          const away = Math.hypot(east - x, other - south);
          nearest = Math.min(nearest, away);
          if (away > apart * 1.2) continue;
          const aside = one.aside + letsPass(one.kind, away);
          const inside = insideOf(tractor, boxOf({ ...one, aside }));
          if (inside > 0.05)
            touched.push(
              `${one.kind}, ${inside.toFixed(2)} m, press ${press}, second ${seconds.toFixed(1)}`,
            );
        }
      }
    }
    // It does pass next to them
    expect(nearest).toBeLessThan(1.5);
    expect(touched).toEqual([]);
  });
});
