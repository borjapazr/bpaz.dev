import path from 'node:path';

import { buoysOnMap, offshore } from '@bpaz/map-data';

import { root } from './lens.ts';
import { io, type Thing, thingsIn } from './read-map.ts';
import type { Vector } from './vector.ts';

/** Where the sign of a buoy is, in metres over the water, and how the ones with a good side are turned. */
const signHeight = 3.78;
const goodSide = -0.55;
const hasGoodSide = new Set(['windows', 'hexagon', 'cursor']);

interface Spot {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly turn: number;
}

function put(thing: Thing, { x, y, z, turn }: Spot, copy: number): Thing {
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  const points = thing.points.map(([a, b, c]): Vector => [
    x + a * cos + c * sin,
    y + b,
    z - a * sin + c * cos,
  ]);
  return { ...thing, points, copy };
}

const read = async (piece: string): Promise<Thing[]> => {
  const file = path.join(root, 'apps/web/public/world', `${piece}.glb`);
  return thingsIn(await io.read(file), piece, () => true);
};
const called = (things: readonly Thing[], name: string): Thing[] =>
  things.filter((thing) => thing.name === name);

/** What the website moves by itself, standing still for the plan: the buoys of the articles, and who works on the open sea. */
export async function readFloating(): Promise<{
  readonly buoys: Thing[];
  readonly boats: Thing[];
}> {
  const [signs, boats, others] = await Promise.all([
    read('buoys'),
    read('boats'),
    read('offshore'),
  ]);
  return {
    buoys: buoysOnMap.flatMap(({ emblem, x, z }, copy) => {
      const turn = hasGoodSide.has(emblem) ? goodSide : 0;
      const bodies = called(signs, 'move_body').map((body) =>
        put(body, { x, y: 0, z, turn: 0 }, copy),
      );
      return bodies.concat(
        called(signs, `move_${emblem}`).map((sign) =>
          put(sign, { x, y: signHeight, z, turn }, copy),
        ),
      );
    }),
    boats: offshore.flatMap(({ kind, x, z, turn }, copy) =>
      called([...boats, ...others], `move_${kind}`).map((thing) =>
        put(thing, { x, y: 0, z, turn }, copy),
      ),
    ),
  };
}
