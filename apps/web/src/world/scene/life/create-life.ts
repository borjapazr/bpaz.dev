import type { Group } from 'three';

import type { Point3 } from '../../domain/camera.ts';
import { loadModel } from '../load-layer.ts';
import { type Boats, createBoats } from './boats.ts';
import { createGulls } from './gulls.ts';
import type { Moving } from './moving.ts';
import { loadRoutes } from './routes.ts';
import { createTraffic, type Traffic } from './traffic.ts';
import { createTurbines } from './turbines.ts';
import { createWalkers } from './walkers.ts';
import { createWelder } from './welder.ts';

export interface Life extends Moving {
  /** Where the boats will be, so many seconds from now: at sea there are turns. */
  readonly boatsIn: Boats['whereIn'];
  /** Whether there is nothing with wheels so near a point. */
  readonly isRoadFree: Traffic['isFree'];
}

/**
 * Everything that moves on its own. It comes last, when the map is complete, and weighs as much as
 * a picture: without it the map is still, and that is all.
 */
export async function createLife(
  turbinesLayer: Group | null,
  /** Who is on the road without a car. */
  onFoot: () => readonly Point3[],
  hour: () => number,
): Promise<Life> {
  const [routes, vehicles, boats, people] = await Promise.all([
    loadRoutes(),
    loadModel('vehicles'),
    loadModel('boats'),
    loadModel('people'),
  ]);
  const fleet = createBoats(boats, routes);
  const traffic = createTraffic(vehicles, routes, onFoot);
  const everything: readonly Moving[] = [
    traffic,
    fleet,
    createWalkers(people, routes),
    createGulls(),
    createWelder(hour),
    ...(turbinesLayer ? [createTurbines(turbinesLayer)] : []),
  ];
  return {
    boatsIn: (seconds) => fleet.whereIn(seconds),
    isRoadFree: (x, z, radius) => traffic.isFree(x, z, radius),
    objects: everything.flatMap(({ objects }) => objects),
    paint(mood) {
      for (const one of everything) one.paint(mood);
    },
    move(elapsed, seconds) {
      for (const one of everything) one.move(elapsed, seconds);
    },
  };
}
