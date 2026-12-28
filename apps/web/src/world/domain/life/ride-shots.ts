import type { CameraView } from '@bpaz/map-data';

import type { Point3 } from '../camera.ts';
import { smoothstep } from '../entrance/timeline.ts';
import { add, mix, scale } from '../vector.ts';
import {
  bikeAt,
  farewell,
  goodbye,
  guestAt,
  guestPlace,
  looksBack,
  marks,
  metresAt,
  rideTakesAll,
} from './ride.ts';

/** How the camera sees a moment of a scene of the map. */
export interface Shot {
  readonly view: CameraView;
  /** How many times nearer the lens brings it. */
  readonly zoom: number;
}

export interface Screen {
  /** On a phone that stands up there is less room to the sides. */
  readonly isTall: boolean;
  /** Towards where the moon is. */
  readonly moon: Point3;
}

const cows: Point3 = { x: -14.3, y: 3.9, z: 5.6 };
/** How far the camera is from who crosses the moon. */
const fromAfar = 92;

/** They get up from the grass, with the hut behind. */
function onTheGrass(seconds: number, isTall: boolean): CameraView {
  return {
    x: isTall ? -23.6 : -23.9,
    y: 4.75,
    z: 20,
    distance: isTall ? 11 : 8.4,
    azimuth: 1.75 - seconds * 0.035,
    elevation: 0.17,
  };
}

/** From the other side of the water: the cows, the road and who comes along it. */
function byTheRiver(seconds: number, isTall: boolean): CameraView {
  const metres = metresAt(seconds);
  const { takesOff } = marks;
  const follows = 0.22 + 0.63 * smoothstep(takesOff - 7, takesOff + 5, metres);
  return {
    ...mix(cows, bikeAt(seconds, 0), follows),
    distance: isTall ? 13.5 : 9.6,
    azimuth: -1.5 + 0.35 * smoothstep(takesOff, takesOff + 9, metres),
    elevation: 0.1,
  };
}

/** Next to them, with the lighthouse going round behind. */
function overTheSea(seconds: number, isTall: boolean): CameraView {
  const [behind, ahead] = [bikeAt(seconds, 1), bikeAt(seconds, 0)];
  const { takesOff, moonFrom } = marks;
  const along = (metresAt(seconds) - takesOff) / (moonFrom - takesOff);
  const middle = mix(behind, ahead, 0.6);
  return {
    ...middle,
    y: middle.y - 0.2,
    distance: isTall ? 17 : 11.5,
    // From behind, and little by little from outside of the curve
    azimuth: ahead.turn - Math.PI / 2 + 0.75 + 0.75 * smoothstep(0.2, 0.8, along),
    elevation: 0.17 - 0.07 * smoothstep(0.2, 0.8, along),
  };
}

/** The camera does not move: it is them who go by. */
function acrossTheMoon({ isTall, moon }: Screen): Shot {
  const where: Point3 = { x: -47, y: 14.75, z: 34 };
  const eye = add(where, scale(moon, -fromAfar));
  const flat = Math.hypot(moon.x, moon.z);
  return {
    view: {
      ...where,
      distance: fromAfar,
      azimuth: Math.atan2(eye.x - where.x, eye.z - where.z),
      elevation: Math.atan2(-moon.y, flat),
    },
    zoom: isTall ? 3.1 : 4.2,
  };
}

/** From the east, with the hut behind, and with room over them for who comes. */
function byTheGate(seconds: number, isTall: boolean): CameraView {
  const [from, to] = [farewell - 6, farewell + goodbye.out];
  const azimuth = 1.66 - 0.45 * smoothstep(from, to, seconds);
  const aside = isTall ? 0 : 1.4;
  return {
    x: -23 - Math.cos(azimuth) * aside,
    y: isTall ? 5.6 : 6,
    z: 19.95 + Math.sin(azimuth) * aside,
    distance: isTall ? 19 : 15.5,
    azimuth,
    elevation: 0.075,
  };
}

/** Who goes home, from near: they look back, and wave. */
function onTheirWay(seconds: number, isTall: boolean): CameraView {
  const { x, y, z } = guestPlace(seconds);
  const since = seconds - farewell - goodbye.rises;
  return {
    x,
    // It lets them go up before following them
    y: y + 0.22 - guestAt(seconds).rises * 0.35,
    z,
    distance: (isTall ? 4.2 : 2.7) + since * 0.3,
    azimuth: looksBack + since * 0.1,
    elevation: -0.02,
  };
}

const plain = (view: CameraView): Shot => ({ view, zoom: 1 });

/** The film of the ride. Null when it is over, or before it begins. */
export function rideShot(seconds: number, screen: Screen): Shot | null {
  if (seconds < 0 || seconds > rideTakesAll) return null;
  const { isTall } = screen;
  const metres = metresAt(seconds);
  if (metres < 1.2) return plain(onTheGrass(seconds, isTall));
  if (metres < marks.takesOff + 9) return plain(byTheRiver(seconds, isTall));
  if (metres < marks.moon - 10) return plain(overTheSea(seconds, isTall));
  if (metres < marks.moon + 15) return acrossTheMoon(screen);
  const isLeaving = seconds > farewell + goodbye.rises - 0.3 && seconds < farewell + 3.7;
  return plain(isLeaving ? onTheirWay(seconds, isTall) : byTheGate(seconds, isTall));
}
