import type { CameraView } from '@bpaz/map-data';

import type { Point3 } from '../camera.ts';
import { smoothstep } from '../entrance/timeline.ts';
import { add, mix } from '../vector.ts';
import { borjaPlace } from './brothers.ts';
import type { Shot } from './ride-shots.ts';
import type { OnRoute, Route } from './route.ts';
import { smoothRoute } from './smooth-route.ts';

/** Where she waits: on the path of the lighthouse, by the milestone. */
export const perch: Point3 = { x: -51.3, y: 3.95, z: 8.6 };
/** Next to him, in the square. */
export const meets: Point3 = { x: borjaPlace.x + 1.02, y: borjaPlace.y, z: borjaPlace.z + 0.35 };

/** From the square to the road of the village. */
const outOfTheSquare = [
  [36.4, 4.62, -5.4],
  [37.5, 4.6, -7.5],
  [39.7, 4.59, -8.15],
  [42.5, 4.59, -7.35],
  [45.5, 4.59, -6.95],
  [47.5, 4.59, -6.6],
  [48.6, 4.6, -5.2],
] as const;
/** The last metres, to where one sees the sun go down. */
const toTheSea = [
  [-40.7, 1.72, 3.9],
  [-39.75, 1.74, 4.35],
] as const;

type Place = readonly [number, number, number];

/** The points of a route between the nearest ones to two places, from one to the other. */
function stretch(
  points: readonly number[],
  from: readonly [number, number],
  to: readonly [number, number],
): Place[] {
  const all = Array.from({ length: points.length / 3 }, (_, index): Place => [
    (points[index * 3] ?? 0) / 100,
    (points[index * 3 + 1] ?? 0) / 100,
    (points[index * 3 + 2] ?? 0) / 100,
  ]);
  const nearest = ([x, z]: readonly [number, number], after = 0) =>
    all.reduce(
      (best, one, index) =>
        index >= after && Math.hypot(one[0] - x, one[2] - z) < best.away
          ? { index, away: Math.hypot(one[0] - x, one[2] - z) }
          : best,
      { index: after, away: Infinity },
    ).index;
  const start = nearest(from);
  return all.slice(start, nearest(to, start) + 1);
}

/** With so many points a smooth way is not smooth. */
const thin = (places: Place[]) => places.filter((_, index) => index % 2 === 0);

/** Their way: the road of the village, the big roundabout, Ordes, A Coruña and down to the harbour. */
export function wayToTheSea(bus: readonly number[], coast: readonly number[]): Route {
  return smoothRoute(
    [
      ...outOfTheSquare,
      ...thin(stretch(bus, [48.7, -2.5], [22.3, 8.8])),
      ...thin(stretch(bus, [21.1, 7.6], [27.6, -40])),
      ...thin(stretch(coast, [27.5, -46.4], [-40.9, 1.7])),
      ...toTheSea,
    ],
    false,
    0.5,
  );
}

const fastest = 11.5;
/** The moments of the story, in seconds. */
export const beats = {
  flies: 0.7,
  lands: 6.2,
  isHer: 6.7,
  rides: 10.4,
} as const;
const speedsUp = 3.2;
const brakes = 4;

export interface Trip {
  readonly way: Route;
  readonly arrives: number;
  readonly takes: number;
  readonly metresAt: (seconds: number) => number;
}

/** The way is long, and a film has cuts: they are seen leaving, and then arriving. */
const [leaving, arriving] = [136, 106];

/** How long it takes, with the first metres and the last ones slowly. */
export function tripOn(way: Route): Trip {
  const seen = Math.min(way.length, leaving + arriving);
  const [first, last] = [(fastest * speedsUp) / 2, (fastest * brakes) / 2];
  const cruise = (seen - first - last) / fastest;
  const arrives = beats.rides + speedsUp + cruise + brakes;
  const along = (seconds: number): number => {
    const since = seconds - beats.rides;
    if (since <= 0) return 0;
    if (since < speedsUp) return (fastest * since ** 2) / (2 * speedsUp);
    if (since < speedsUp + cruise) return first + (since - speedsUp) * fastest;
    const left = Math.max(0, arrives - seconds);
    return seen - (fastest * left ** 2) / (2 * brakes);
  };
  return {
    way,
    arrives,
    takes: arrives + 9,
    metresAt(seconds) {
      const metres = along(seconds);
      return metres < leaving ? metres : metres + way.length - seen;
    },
  };
}

export interface MotoPose extends OnRoute {
  readonly lean: number;
  readonly metres: number;
  readonly speed: number;
}

export function motoAt({ way, metresAt }: Trip, seconds: number): MotoPose {
  const metres = metresAt(seconds);
  // On the cut it would be the speed of light
  const speed = Math.min(fastest, (metresAt(seconds + 0.05) - metresAt(seconds - 0.05)) / 0.1);
  const here = way.at(metres);
  const [before, after] = [way.at(metres - 1.4).turn, way.at(metres + 1.8).turn];
  const bend = Math.atan2(Math.sin(after - before), Math.cos(after - before));
  // Nearer the line than the cars, that let them pass
  const aside = -0.3 * smoothstep(8, 16, metres) * smoothstep(0, 12, way.length - metres);
  return {
    ...here,
    x: here.x + Math.sin(here.turn) * aside,
    z: here.z + Math.cos(here.turn) * aside,
    lean: Math.max(-0.42, Math.min(0.42, bend * 0.55)) * (speed / fastest),
    metres,
    speed,
  };
}

/** The magpie on her way to him: up from the rocks, over the bay, and down among the trees. */
const flight = smoothRoute(
  [
    [perch.x, perch.y + 0.2, perch.z],
    [-49, 7.5, 7],
    [-40, 12, 4],
    [-20, 15, 2],
    [2, 17.5, 2],
    [22, 14, 2.2],
    [32, 8.6, 1.6],
    [meets.x, meets.y + 0.8, meets.z],
  ],
  false,
);

export interface MagpiePose extends OnRoute {
  /** From 0, sitting, to 1, flying. */
  readonly flies: number;
}

/** Null once she is not a magpie any more. */
export function magpieAt(seconds: number): MagpiePose | null {
  if (seconds > beats.isHer) return null;
  const part = Math.min(1, Math.max(0, (seconds - beats.flies) / (beats.lands - beats.flies)));
  const eased = part < 0.5 ? 2 * part ** 2 * 0.98 + 0.02 * part : 1 - 2 * (1 - part) ** 2;
  return {
    ...flight.at(eased * flight.length),
    flies: smoothstep(0, 0.06, part) * (1 - smoothstep(0.97, 1, part)),
  };
}

/** How much of her there is, once the feathers are in the air. */
export const herAt = (seconds: number): number =>
  smoothstep(beats.isHer - 0.15, beats.isHer + 0.3, seconds);

/** Two of them cross the evening when they arrive: one would be bad luck. */
export function twoAt(trip: Trip, seconds: number, index: 0 | 1): OnRoute | null {
  const since = seconds - trip.arrives - 0.8 - index * 0.3;
  if (since < 0 || since > 8) return null;
  return {
    x: -44.5 - since * 0.35 - index * 0.5,
    y: 3.5 + since * 0.42 + Math.sin(since * 1.7 + index) * 0.16 + index * 0.35,
    z: -4 + since * 2.1 - index * 0.7,
    turn: -Math.PI / 2 - 0.16,
    climb: 0.16,
  };
}

const plain = (view: CameraView): Shot => ({ view, zoom: 1 });

/** The camera of the story. */
export function twoMagpiesShot(trip: Trip, seconds: number, isTall: boolean): Shot | null {
  if (seconds < 0 || seconds > trip.takes) return null;
  const far = isTall ? 1.5 : 1;
  if (seconds < beats.lands - 0.5) {
    const { x, y, z, turn } = magpieAt(seconds) ?? { ...perch, turn: 0 };
    const up = smoothstep(beats.flies, beats.flies + 1.4, seconds);
    return plain({
      x,
      y: y + 0.1,
      z,
      distance: (3.6 + up * 1.2) * far,
      // Behind her, a bit to a side
      azimuth: 0.7 + (turn - Math.PI / 2 - 0.35 - 0.7) * up,
      elevation: 0.2 + up * 0.08,
    });
  }
  if (seconds < beats.rides - 0.1) {
    const since = seconds - beats.lands;
    return plain({
      x: (borjaPlace.x + meets.x) / 2,
      y: borjaPlace.y + 0.86,
      z: (borjaPlace.z + meets.z) / 2,
      distance: (4.3 - since * 0.22) * far,
      azimuth: -0.28 + since * 0.07,
      elevation: 0.08,
    });
  }
  const moto = motoAt(trip, seconds);
  const back = moto.turn - Math.PI / 2;
  const { metres } = moto;
  const at = add(moto, { x: 0, y: 0.95, z: 0 });
  const whole = trip.way.length;
  if (seconds > trip.arrives - 2.2) {
    const slow = smoothstep(trip.arrives - 2.2, trip.takes, seconds);
    return plain({
      ...mix(at, { x: -44, y: 3.2, z: 5.6 }, 0.12 + slow * 0.2),
      distance: (6.4 + slow * 3) * far,
      azimuth: 1.32 - slow * 0.1,
      elevation: 0.09,
    });
  }
  // From behind as in the games, and every so often from where nobody plays them
  const left = whole - metres;
  if (metres < 11) return plain({ ...at, distance: 4.4 * far, azimuth: 2.95, elevation: 0.14 });
  if (metres < 34)
    return plain({ ...at, distance: 4.6 * far, azimuth: back + 0.2, elevation: 0.2 });
  if (metres < 62) {
    const turned = (metres - 34) * 0.014;
    return plain({
      ...at,
      distance: 3.4 * far,
      azimuth: back + 2.62 - turned,
      elevation: 0.09,
    });
  }
  if (metres < leaving)
    return plain({ ...at, distance: 4.9 * far, azimuth: back - 0.1, elevation: 0.22 });
  if (left > 88)
    return plain({ ...at, distance: 3.3 * far, azimuth: back + Math.PI - 0.42, elevation: 0.08 });
  if (left > 52) return plain({ ...at, distance: 4.9 * far, azimuth: back + 0.08, elevation: 0.2 });
  return plain({ ...at, distance: 4 * far, azimuth: back + 1.05, elevation: 0.12 });
}

/** What is said, and when. The first one is for the first greeting. */
export const saysAt = (trip: Trip): readonly number[] => [
  0.4,
  beats.isHer + 0.8,
  trip.arrives + 1.6,
];
