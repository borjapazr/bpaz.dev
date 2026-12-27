import type { FestivalId } from '@bpaz/contracts';
import { DoubleSide, Mesh, MeshLambertMaterial } from 'three';

import type { HeightMap } from '../../domain/height-map.ts';
import { type Moving, shapeOf } from '../life/moving.ts';
import { loadModel } from '../load-layer.ts';
import { createCarnival } from './carnival.ts';
import { createChristmas } from './christmas.ts';
import { createFires } from './fires.ts';
import { createSamain } from './samain.ts';

const nothing = () => {};

/** The boxes of grapes and whoever picks them. Nobody runs in a harvest. */
async function createHarvest(): Promise<Moving> {
  const shape = shapeOf(await loadModel('grape-harvest'), 'move_all');
  const people = new Mesh(shape, new MeshLambertMaterial({ vertexColors: true, side: DoubleSide }));
  people.castShadow = true;
  return { objects: [people], paint: nothing, move: nothing };
}

/** What the map only has in its season. Each one is a small file that travels when it is its time. */
export function createFestival(id: FestivalId, ground: HeightMap): Promise<Moving> {
  switch (id) {
    case 'christmas':
      return createChristmas();
    case 'carnival':
      return createCarnival();
    case 'samain':
      return createSamain(ground);
    case 'san-juan':
    case 'magosto':
      return createFires(id);
    case 'grape-harvest':
      return createHarvest();
    case 'corn':
      // It is always on the map. What changes is the day, and `fields.ts` does the rest
      return Promise.resolve({ objects: [], paint: nothing, move: nothing });
  }
}
