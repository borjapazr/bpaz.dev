import { readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { createRoadTraffic, type Vehicle } from './road-traffic.ts';
import { bodies } from './streets.ts';
import { needsFree, waitHere } from './tractor.ts';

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

describe('the traffic of the map (LIF-20)', () => {
  // Hours were driven to find the jams. These minutes have each one of their crossings, and CI is five times slower
  const minutes = 4;

  // One of each four times that somebody looked at a crossing there was a car inside another one
  it.each([20, 27])('nobody goes through anybody, at %i pictures a second', (pace) => {
    const traffic = createRoadTraffic(roads);
    const { vehicles } = traffic;
    let [deepest, touching] = [0, 0];
    for (let frame = 0; frame < minutes * 60 * pace; frame++) {
      traffic.ride(1 / pace);
      if (frame % 4 > 0) continue;
      const boxes = vehicles.map(boxOf);
      for (const [index, one] of boxes.entries())
        for (const other of boxes.slice(index + 1)) {
          if (Math.hypot(one.x - other.x, one.z - other.z) > 2.1) continue;
          const inside = insideOf(one, other);
          deepest = Math.max(deepest, inside);
          if (inside > 0.05) touching += 1;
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
    for (let frame = 0; frame < minutes * 60 * 20; frame++) {
      const before = vehicles.map(({ metres }) => metres);
      traffic.ride(1 / 20);
      for (const [index, { metres, way }] of vehicles.entries()) {
        const went = (metres - (before[index] ?? 0) + way.length) % way.length;
        // Whoever goes back for another one to pass has not gone round
        gone[index] = (gone[index] ?? 0) + (went < 1 ? went : 0);
        still[index] = went > 0 && went < 1 ? 0 : (still[index] ?? 0) + 1 / 20;
        expect(still[index]).toBeLessThan(180);
      }
    }
    const pace = gone.reduce((sum, metres) => sum + metres, 0) / gone.length / (minutes * 60);
    expect(pace).toBeGreaterThan(1.7);
    expect(Math.min(...gone)).toBeGreaterThan(minutes * 60 * 0.7);
  });

  it('stops for whoever is on the road', () => {
    const traffic = createRoadTraffic(roads);
    const { vehicles } = traffic;
    for (let frame = 0; frame < 30 * 60; frame++) {
      traffic.ride(1 / 30, [waitHere]);
      for (const { kind, way, metres } of vehicles) {
        const nose = way.at(metres + bodies[kind].long);
        expect(Math.hypot(nose.x - waitHere.x, nose.z - waitHere.z)).toBeGreaterThan(0.3);
      }
    }
  });

  it('lets the tractor go in a moment, whenever it is pressed (LIF-14)', () => {
    const traffic = createRoadTraffic(roads);
    let [waits, presses] = [0, 0];
    for (let minute = 0; minute < 30; minute++) {
      for (let frame = 0; frame < 7 * 20; frame++) traffic.ride(1 / 20);
      let seconds = 0;
      while (!needsFree.every(({ x, z: south, radius }) => traffic.isFree(x, south, radius))) {
        traffic.ride(1 / 20, [waitHere]);
        seconds += 1 / 20;
      }
      presses += 1;
      waits += seconds;
      expect(seconds).toBeLessThan(9);
    }
    expect(waits / presses).toBeLessThan(1.2);
  });
});
