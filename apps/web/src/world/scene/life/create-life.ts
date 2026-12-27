import type { Group } from 'three';

import { loadModel } from '../load-layer.ts';
import { createBoats } from './boats.ts';
import { createGulls } from './gulls.ts';
import type { Moving } from './moving.ts';
import { loadRoutes } from './routes.ts';
import { createTraffic } from './traffic.ts';
import { createTurbines } from './turbines.ts';

/**
 * Everything that moves on its own. It comes last, when the map is complete, and weighs as much as
 * a picture: without it the map is still, and that is all.
 */
export async function createLife(turbinesLayer: Group | null): Promise<Moving> {
  const [routes, vehicles, boats] = await Promise.all([
    loadRoutes(),
    loadModel('vehicles'),
    loadModel('boats'),
  ]);
  const everything: readonly Moving[] = [
    createTraffic(vehicles, routes),
    createBoats(boats, routes),
    createGulls(),
    ...(turbinesLayer ? [createTurbines(turbinesLayer)] : []),
  ];
  return {
    objects: everything.flatMap(({ objects }) => objects),
    paint(mood) {
      for (const one of everything) one.paint(mood);
    },
    move(elapsed, seconds) {
      for (const one of everything) one.move(elapsed, seconds);
    },
  };
}
