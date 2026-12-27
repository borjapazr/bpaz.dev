import type { FestivalId } from '@bpaz/contracts';
import type { Group } from 'three';

import type { HeightMap } from '../../domain/height-map.ts';
import type { Moving } from '../life/moving.ts';
import { createCarnival } from './carnival.ts';
import { createChristmas } from './christmas.ts';
import { createFires } from './fires.ts';
import { createHarvest } from './harvest.ts';
import { createSamain } from './samain.ts';

const nothing = () => {};

/** What the map only has in its season. Each one is a small file that travels when it is its time. */
export function createFestival(
  id: FestivalId,
  ground: HeightMap,
  nature: Group | null,
): Promise<Moving> {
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
      return createHarvest(nature, ground);
    case 'corn':
      // It is always on the map. What changes is the day, and `fields.ts` does the rest
      return Promise.resolve({ objects: [], paint: nothing, move: nothing });
  }
}
