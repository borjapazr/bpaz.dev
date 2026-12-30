import type { Group } from 'three';

import type { Lookout } from '../camera/lookout.ts';
import { loadModel } from '../land/load-layer.ts';
import { type Boats, createBoats } from './boats.ts';
import { createGulls } from './gulls.ts';
import type { Moving } from './moving.ts';
import { createOffshore } from './offshore.ts';
import { createPlane } from './plane.ts';
import type { Routes } from './routes.ts';
import { createTraffic, type Traffic, type Walker } from './traffic.ts';
import { createTurbines } from './turbines.ts';
import { createWelder } from './welder.ts';

export interface Life extends Moving {
  /** Where the boats will be, so many seconds from now: at sea there are turns. */
  readonly boatsIn: Boats['whereIn'];
  /** Whether there is nothing with wheels so near a point. */
  readonly isRoadFree: Traffic['isFree'];
}

interface Options {
  readonly routes: Promise<Routes>;
  /** The piece of the map with the ones of the wind, once it is here. */
  readonly turbines: Group | null;
  /** Who is on the road without a car. */
  readonly onFoot: () => readonly Walker[];
  readonly hour: () => number;
  readonly isInPicture: Lookout['sees'];
}

/**
 * Everything that moves on its own. It comes last, when the map is complete, and weighs as much as
 * a picture: without it the map is still, and that is all.
 */
export async function createLife({
  routes: coming,
  turbines,
  onFoot,
  hour,
  isInPicture,
}: Options): Promise<Life> {
  const [routes, vehicles, boats, plane, offshore] = await Promise.all([
    coming,
    loadModel('vehicles'),
    loadModel('boats'),
    loadModel('plane'),
    loadModel('offshore'),
  ]);
  const fleet = createBoats(boats, routes);
  const traffic = createTraffic(vehicles, routes, onFoot);
  const everything: readonly Moving[] = [
    traffic,
    fleet,
    createGulls(),
    createPlane(plane),
    createOffshore(offshore, boats, isInPicture),
    createWelder(hour),
    ...(turbines ? [createTurbines(turbines)] : []),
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
