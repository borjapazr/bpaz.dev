import type { Group, Scene } from 'three';

import { loadModel } from '../load-layer.ts';
import type { Mood } from '../moods.ts';
import { createBoats } from './boats.ts';
import { createGulls } from './gulls.ts';
import type { Moving } from './moving.ts';
import { loadRoutes } from './routes.ts';
import { createTraffic } from './traffic.ts';
import { createTurbines } from './turbines.ts';

export interface Life {
  paint(mood: Mood): void;
  move(elapsed: number, seconds: number): void;
}

/**
 * Everything that moves on its own. It comes last, when the map is complete, and weighs as much as
 * a picture: without it the map is still, and that is all.
 */
export async function createLife(scene: Scene, turbinesLayer: Group | null): Promise<Life> {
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
  for (const { objects } of everything) scene.add(...objects);
  return {
    paint(mood) {
      for (const one of everything) one.paint(mood);
    },
    move(elapsed, seconds) {
      for (const one of everything) one.move(elapsed, seconds);
    },
  };
}
