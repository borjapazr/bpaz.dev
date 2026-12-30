import {
  Color,
  DoubleSide,
  type Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Object3D,
  SphereGeometry,
} from 'three';

import { fleet } from '../../domain/life/fleet.ts';
import { createRoute } from '../../domain/life/route.ts';
import type { OnTheWater } from '../../domain/life/sea-creatures.ts';
import { sail } from '../../domain/life/voyage.ts';
import type { Mood } from '../sky/moods.ts';
import { type Moving, shapeOf } from './moving.ts';
import type { Routes } from './routes.ts';
import { createWake } from './water.ts';

export interface Boats extends Moving {
  /** Where the ones that are in sight will be, so many seconds from now. */
  whereIn(seconds: number): readonly OnTheWater[];
}

/** Boats that come from the open sea, enter the ría and leave. Each one keeps to its own water. */
export function createBoats(parts: Group, { boats }: Routes): Boats {
  const material = new MeshLambertMaterial({
    vertexColors: true,
    side: DoubleSide,
    // Their faces are flat, and where each one looks does not travel: `faceted` in `optimise.ts`
    flatShading: true,
  });
  const foam = { value: new Color('#e9f6f4') };
  const clock = { value: 0 };
  const light = new MeshBasicMaterial({ color: '#000' });
  /** How much more than on a good day the sea moves them. */
  let swell = 1;
  const afloat = boats.map(({ kind, speed, points }, index) => {
    const boat = new Object3D();
    const { wake, lamp, sways } = fleet[kind];
    boat.name = `${kind}-${index}`;
    boat.add(new Mesh(shapeOf(parts, `move_${kind}`), material));
    boat.add(createWake(wake, foam, clock));
    const bulb = new Mesh(new SphereGeometry(0.07, 8, 6), light);
    bulb.position.set(...lamp, 0);
    boat.add(bulb);
    const way = createRoute(points, false);
    const voyage = { length: way.length, speed };
    return { boat, way, voyage, sways, metres: way.length * ((index * 0.31 + 0.12) % 0.9) };
  });
  return {
    objects: afloat.map(({ boat }) => boat),
    whereIn: (seconds) =>
      afloat.flatMap(({ way, voyage, metres }) => {
        const then = sail(metres, voyage, seconds);
        return then < way.length ? [way.at(then)] : [];
      }),
    paint({ night, seaFoam, storm }: Mood) {
      swell = 1 + storm * 2.4;
      light.color.set('#ffd9a0').multiplyScalar(0.2 + night * 0.8);
      foam.value.copy(seaFoam);
    },
    move(elapsed, seconds) {
      clock.value = seconds;
      for (const [index, one] of afloat.entries()) {
        const { boat, way, voyage, sways } = one;
        one.metres = sail(one.metres, voyage, elapsed);
        boat.visible = one.metres < way.length;
        const { x, z, turn } = way.at(one.metres);
        boat.position.set(x, Math.sin(seconds * 1.3 + index) * 0.05 * swell, z);
        boat.rotation.set(
          Math.sin(seconds * 0.9 + index * 2) * 0.035 * swell * sways,
          turn,
          Math.sin(seconds * 1.1 + index) * 0.028 * swell * sways,
        );
      }
    },
  };
}
