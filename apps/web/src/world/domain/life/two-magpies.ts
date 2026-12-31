import type { CameraView } from '@bpaz/map-data';

import { type Point3, turnTowards } from '../camera.ts';
import { smoothstep } from '../entrance/timeline.ts';
import { mix } from '../vector.ts';
import { borjaPlace } from './brothers.ts';
import type { Shot } from './ride-shots.ts';
import type { OnRoute, Route } from './route.ts';
import { smoothRoute } from './smooth-route.ts';
import { softRoute } from './soft-route.ts';

/** Where she waits: on top of the milestone of the lighthouse. Whoever comes along its path sees her face. */
export const perch = { x: -51.5, y: 4.145, z: 7.6, turn: -0.2 } as const;
/** Next to him, in the square. */
export const meets: Point3 = { x: borjaPlace.x + 1.02, y: borjaPlace.y, z: borjaPlace.z + 0.35 };

/** From the square to the road of the village, between the lamp and the tractor. */
const outOfTheSquare = [
  [36.9, 4.62, -3.9],
  [37.5, 4.61, -5.2],
  [38.1, 4.6, -6.4],
  [39.1, 4.59, -7.5],
  [40.9, 4.59, -7.85],
  [43, 4.59, -7.4],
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

const fastest = 6.4;
/** The moments of the story, in seconds. */
export const beats = {
  crouches: 1.15,
  flies: 1.45,
  isHer: 7,
  rides: 10.8,
} as const;
/** She is about to be there: from here on, what is seen is the square. */
export const inTheSquare = beats.isHer - 0.5;
const speedsUp = 3.2;
const brakes = 4;

/** From where they are seen, when they have gone so much of a stretch, from 0 to 1. */
interface Angle {
  readonly at: number;
  /** Metres to them, as if they were of the size of people. */
  readonly away: number;
  /** Round them from right behind. Less than zero is by their left: there is the other lane, and nothing in the way. */
  readonly round: number;
  readonly high: number;
}

/**
 * The way is long, and a film has cuts. What is seen of it, in metres from the square: how they leave it, the road of
 * the village, Ordes with its mural, the bends of the wood, and the coast down to the harbour, that is counted from the
 * end. Nobody is on foot next to any of them: on this map people are taller than cars, and next to a motorbike of the
 * size of the cars they would be giants. Where there is no cut the camera goes round them and never stops, or it would
 * not be a ride.
 */
const stretches: readonly { from: number; to: number; angles: readonly Angle[] }[] = [
  { from: 0, to: 4.8, angles: [] },
  {
    from: 15,
    to: 48,
    angles: [
      { at: 0, away: 5.4, round: 0.1, high: 0.3 },
      { at: 1, away: 4.3, round: -2.3, high: 0.27 },
    ],
  },
  {
    from: 95,
    to: 116,
    angles: [
      { at: 0, away: 4.6, round: -0.9, high: 0.24 },
      { at: 1, away: 5.6, round: -0.05, high: 0.32 },
    ],
  },
  {
    from: 156,
    to: 192,
    angles: [
      { at: 0, away: 4.6, round: -2.8, high: 0.2 },
      { at: 1, away: 4, round: -1.7, high: 0.2 },
    ],
  },
  {
    from: -38,
    to: 0,
    angles: [
      { at: 0, away: 4.4, round: -1.3, high: 0.22 },
      { at: 0.6, away: 5.4, round: -0.15, high: 0.28 },
    ],
  },
];
const seen = stretches.reduce((sum, { from, to }) => sum + to - from, 0);

interface Along {
  /** Metres of the way. */
  readonly metres: number;
  /** Which one of the stretches. */
  readonly leg: number;
  /** How much of the stretch, from 0 to 1. */
  readonly part: number;
}

export interface Trip {
  /** Where they go. */
  readonly way: Route;
  /** How that way turns for the camera, that goes after them and is in no hurry. */
  readonly eye: Route;
  readonly arrives: number;
  readonly takes: number;
  readonly at: (seconds: number) => Along;
}

/** How long it takes, with the first metres and the last ones slowly. */
export function tripOn(road: Route): Trip {
  const [first, last] = [(fastest * speedsUp) / 2, (fastest * brakes) / 2];
  const cruise = (seen - first - last) / fastest;
  const arrives = beats.rides + speedsUp + cruise + brakes;
  const gone = (seconds: number): number => {
    const since = seconds - beats.rides;
    if (since <= 0) return 0;
    if (since < speedsUp) return (fastest * since ** 2) / (2 * speedsUp);
    if (since < speedsUp + cruise) return first + (since - speedsUp) * fastest;
    const left = Math.max(0, arrives - seconds);
    return seen - (fastest * left ** 2) / (2 * brakes);
  };
  return {
    way: softRoute(road, 0.7),
    eye: softRoute(road, 2.6),
    arrives,
    takes: arrives + 9,
    at(seconds) {
      let left = gone(seconds);
      for (const [leg, { from, to }] of stretches.entries()) {
        const starts = from < 0 ? road.length + from : from;
        if (left < to - from) return { metres: starts + left, leg, part: left / (to - from) };
        left -= to - from;
      }
      return { metres: road.length, leg: stretches.length - 1, part: 1 };
    },
  };
}

/**
 * How big they are. A car of the map is as long as a table, and so are its roads: with the size that they have in the
 * square they were giants on them. It changes where the film cuts, and nobody sees it.
 */
export const onTheRoad = 0.38;

export interface MotoPose extends OnRoute {
  readonly lean: number;
  readonly metres: number;
  readonly speed: number;
  readonly size: number;
}

export function motoAt({ way, at }: Trip, seconds: number): MotoPose {
  const { metres, leg } = at(seconds);
  // On the cut it would be the speed of light
  const speedAt = (when: number) =>
    Math.min(fastest, Math.max(0, (at(when + 0.05).metres - at(when - 0.05).metres) / 0.1));
  const speed = speedAt(seconds);
  const here = way.at(metres);
  const bend = way.at(metres + 1.6).turn - way.at(metres - 1.6).turn;
  // A bit nearer the line than the cars, that let them pass
  const aside = -0.1 * smoothstep(8, 16, metres) * smoothstep(0, 12, way.length - metres);
  return {
    ...here,
    x: here.x + Math.sin(here.turn) * aside,
    z: here.z + Math.cos(here.turn) * aside,
    // It lifts its nose when it leaves, and looks at the ground when it brakes
    climb: here.climb + (speedAt(seconds + 0.12) - speedAt(seconds - 0.12)) * 0.05,
    lean: Math.max(-0.42, Math.min(0.42, bend * 0.55)) * (speed / fastest),
    metres,
    speed,
    size: leg === 0 ? 1 : onTheRoad,
  };
}

/** The magpie on her way to him: up from her stone, over the bay, and down among the trees. */
const flight = softRoute(
  smoothRoute(
    [
      [perch.x, perch.y, perch.z],
      [-49.7, 5.7, 8.5],
      [-46, 8.9, 7.2],
      [-40, 12, 4],
      [-20, 15, 2],
      [2, 17.5, 2],
      [22, 14, 2.2],
      [32, 8.6, 1.6],
      [meets.x, meets.y + 0.8, meets.z],
    ],
    false,
  ),
  0.9,
);

/** She has heard you: from here to `crouches` she leaves what she was doing, and then she bends her legs. */
export const readyAt = (seconds: number) => ({
  ready: smoothstep(0, 0.35, seconds),
  crouch: smoothstep(beats.crouches, beats.flies - 0.05, seconds),
  turn: perch.turn + (flight.at(0).turn - perch.turn) * smoothstep(0.7, beats.flies, seconds),
});

export interface Flight extends OnRoute {
  /** From 0, when her feet leave the ground, to 1. */
  readonly flies: number;
  /** How hard her wings work: to leave, and to brake. */
  readonly effort: number;
  readonly rears: number;
}

/** Null while she is on the ground, and once she is not a magpie any more. */
export function flightAt(seconds: number): Flight | null {
  const since = seconds - beats.flies;
  const lasts = beats.isHer - beats.flies;
  if (since < 0 || since > lasts) return null;
  const part = since / lasts;
  // She leaves with a jump, and not little by little
  const eased = 0.14 * part + 0.86 * smoothstep(0, 1, part);
  const rears = smoothstep(0.88, 1, part);
  return {
    ...flight.at(eased * flight.length),
    flies: smoothstep(0, 0.4, since),
    effort: Math.max(1 - smoothstep(0.7, 1.7, since), rears),
    rears,
  };
}

/** How much of her there is, once the feathers are in the air. */
export const herAt = (seconds: number): number =>
  smoothstep(beats.isHer - 0.1, beats.isHer + 0.3, seconds);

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
  if (seconds < inTheSquare) {
    const { x, y, z, turn } = flightAt(seconds) ?? perch;
    const up = smoothstep(beats.flies, beats.flies + 1.5, seconds);
    return plain({
      x,
      y: y + 0.24 - up * 0.14,
      z,
      distance: (3 + up * 1.8) * far,
      // Behind her, a bit to a side
      azimuth: 0.7 + (turn - Math.PI / 2 - 0.35 - 0.7) * up,
      elevation: 0.2 + up * 0.08,
    });
  }
  if (seconds < beats.rides - 0.1) {
    const since = seconds - inTheSquare;
    return plain({
      x: (borjaPlace.x + meets.x) / 2,
      y: borjaPlace.y + 0.86,
      z: (borjaPlace.z + meets.z) / 2,
      distance: (4.3 - since * 0.22) * far,
      azimuth: -0.28 + since * 0.07,
      elevation: 0.08,
    });
  }
  const follows = onTheRoadView(trip, seconds, far);
  const stops = smoothstep(trip.arrives - 3.2, trip.arrives + 0.4, seconds);
  return plain(stops > 0 ? halfWay(follows, atTheHarbour(trip, seconds, far), stops) : follows);
}

const between = (one: number, other: number, amount: number) => one + (other - one) * amount;

function halfWay(one: CameraView, other: CameraView, amount: number): CameraView {
  return {
    ...mix(one, other, amount),
    distance: between(one.distance, other.distance, amount),
    azimuth: one.azimuth + turnTowards(one.azimuth, other.azimuth) * amount,
    elevation: between(one.elevation, other.elevation, amount),
  };
}

/** Round them, and as near as they are small. */
function onTheRoadView(trip: Trip, seconds: number, far: number): CameraView {
  const { x, z, size, metres } = motoAt(trip, seconds);
  const { leg, part } = trip.at(seconds);
  const { y, turn } = trip.eye.at(metres);
  const middle = { x, y: y + 0.95 * size, z };
  const [first, ...rest] = stretches[leg]?.angles ?? [];
  // They come to it, with the fountain behind. From any other side there is a lamp or a tree before them
  if (!first) return { ...middle, distance: 4.6 * far, azimuth: 3.1, elevation: 0.12 };
  let { away, round, high }: Omit<Angle, 'at'> = first;
  let before = first.at;
  for (const next of rest) {
    const amount = smoothstep(before, next.at, part);
    away = between(away, next.away, amount);
    round = between(round, next.round, amount);
    high = between(high, next.high, amount);
    before = next.at;
  }
  return {
    ...middle,
    distance: away * far * size,
    azimuth: turn - Math.PI / 2 + round,
    // From a side it looks over whoever comes the other way
    elevation: high + 0.32 * Math.sin(round) ** 2,
  };
}

/** They have stopped to see the sun go down. */
function atTheHarbour(trip: Trip, seconds: number, far: number): CameraView {
  const slow = smoothstep(trip.arrives - 2.2, trip.takes, seconds);
  const { x, y, z } = trip.way.at(trip.way.length);
  return {
    ...mix({ x, y: y + 0.4, z }, { x: -44, y: 2.6, z: 5.6 }, 0.06 + slow * 0.12),
    distance: (3.2 + slow * 1.7) * far,
    azimuth: 1.32 - slow * 0.1,
    elevation: 0.12,
  };
}

/** What is said, and when. The first one is for the first greeting. */
export const saysAt = (trip: Trip): readonly number[] => [
  0.4,
  beats.isHer + 0.8,
  trip.arrives + 1.6,
];
