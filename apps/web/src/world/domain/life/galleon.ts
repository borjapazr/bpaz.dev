import type { CameraView } from '@bpaz/map-data';

import type { Point3 } from '../camera.ts';
import { smoothstep } from '../entrance/timeline.ts';
import { add, lengthOf, mix } from '../vector.ts';
import type { Screen, Shot } from './ride-shots.ts';
import type { OnTheWater, WhoIsIn } from './sea-creatures.ts';
import { smoothRoute } from './smooth-route.ts';

/** On top of the cave, wedged between two stones: `art/pieces/galleon.py`. */
export const doubloon: Point3 = { x: -30.8, y: 7.82, z: 26.4 };
/** The lamp of the lighthouse: it is what is seen through its lowest hole. */
const lamp: Point3 = { x: -54.6, y: 11.3, z: 8.9 };
/** How the coin is turned, for its face to look there. */
export const facesLamp = Math.atan2(lamp.x - doubloon.x, lamp.z - doubloon.z);
const lowestHole = 0.1;

/** From inside of the cave, out to the sea, and away to where the sun goes down. */
const way = smoothRoute(
  (
    [
      [-28.6, 25.65],
      [-31.1, 26.35],
      [-34.6, 27.3],
      [-38.6, 28.4],
      [-44, 29.9],
      [-51.5, 31],
      [-61, 29],
      [-70, 22.4],
      [-79, 11],
      [-89, -3.4],
      [-103, -22],
      [-126, -50],
      [-160, -92],
      [-200, -140],
    ] as const
  ).map(([x, z]) => [x, 0, z] as const),
  false,
);

/**
 * What happens at each second. The music says it: strings on tiptoe while the cave wakes up, the whole orchestra with
 * its sails, and all of it once more, bigger, when it goes away. A beat is 0.78 seconds, and each one has three parts.
 */
export const beats = {
  trembles: 3,
  comesOut: 6.4,
  opensSails: 9.2,
  alongside: 12.2,
  leaves: 17.84,
  /** The orchestra opens with everything it has, and so do its guns. */
  salutes: 18.62,
  ends: 29.2,
} as const;
/** After the scene it is still on its way, for who stays to look. */
export const galleonTakes = beats.ends + 16;
/** What is said, and the second of each thing. */
export const lines = [0.2, beats.comesOut + 1.2, beats.leaves + 3] as const;

/** Metres that it has gone: slow while it scrapes the walls, and then the wind finds it. */
function metresAt(seconds: number): number {
  const out = Math.max(0, seconds - beats.comesOut);
  const slow = 1.35 * out ** 2 * 0.5;
  // From the third second it goes at three metres and a half, and then at five
  if (out < 2.6) return slow;
  const first = 1.35 * 2.6 ** 2 * 0.5;
  const since = out - 2.6;
  const gains = Math.min(since, 6);
  return first + 3.51 * since + (0.3 * gains ** 2) / 2 + 1.8 * Math.max(0, since - 6);
}

export interface Sailing extends OnTheWater {
  readonly y: number;
  readonly turn: number;
  /** Up and down of its bow, and from one side to the other. */
  readonly pitch: number;
  readonly roll: number;
  /** From 0, in the dark, to 1, under way. */
  readonly speed: number;
  /** How far it is on its way out, from 0 to 1: before that there is nobody. */
  readonly shown: number;
}

export function sailsAt(seconds: number): Sailing {
  const metres = Math.min(way.length, metresAt(seconds));
  const { x, z, turn } = way.at(metres);
  const speed = smoothstep(beats.comesOut, beats.comesOut + 6, seconds);
  return {
    x,
    z,
    // Old ships are heavy: they take their time to go up and down
    y: -0.05 + Math.sin(seconds * 1.15) * 0.05 * speed,
    turn,
    pitch: Math.sin(seconds * 1.15 + 0.9) * 0.035 * speed,
    roll: Math.sin(seconds * 0.8) * 0.045 * speed - 0.05 * speed,
    speed,
    shown: smoothstep(beats.trembles, beats.comesOut, seconds),
  };
}

/** Where each gun is along the ship, from its middle, and how high: `GUNS` in `art/pieces/galleon.py`. */
export const guns = [0.94, 0.56, 0.16, -0.26, -0.66] as const;
export const gunHeight = 0.42;
/** One after another, from the bow, and both sides at once. */
export const firesAt = (gun: number): number => beats.salutes + gun * 0.26;

/** The ones that fire between two moments. */
export const shotsBetween = (before: number, now: number): readonly number[] =>
  guns.flatMap((_, gun) => (before < firesAt(gun) && now >= firesAt(gun) ? [gun] : []));

/** A point of the ship on the map: ahead of its middle, over the water and to its side. */
export function onBoard({ x, z, turn }: Sailing, ahead: number, up: number, aside: number): Point3 {
  return {
    x: x + Math.cos(turn) * ahead + Math.sin(turn) * aside,
    y: up,
    z: z - Math.sin(turn) * ahead + Math.cos(turn) * aside,
  };
}

/** How open each sail is, one after another. */
export const openAt = (seconds: number, index: number): number =>
  smoothstep(0, 1, (seconds - beats.opensSails - index * 0.36) / 0.9);

export interface FallingStone extends Point3 {
  readonly turn: number;
  readonly size: number;
}

const stones = [
  [-1.5, 3.4, 0.3, 0.2],
  [0.9, 3.7, 0.9, 0.16],
  [-0.4, 4, 1.4, 0.26],
  [1.6, 3.3, 1.7, 0.14],
  [-1, 3.6, 2.1, 0.12],
  [0.3, 3.9, 2.5, 0.22],
  [1.2, 3.6, 2.9, 0.18],
  [-1.7, 3.2, 3.1, 0.15],
] as const;
export const stonesCount = stones.length;
/** Where the dark of the cave is, and what sleeps in it. */
const inside = { x: -30.4, z: 26.2 } as const;
/** The mouth of the cave, and which way its two sides are. */
const mouth: Point3 = { x: -33.7, y: 0, z: 27.1 };
const aside = { x: 0.267, z: 0.964 } as const;

/** What comes loose over the mouth when the cave wakes up. Null before and after. */
export function stoneAt(seconds: number, index: number): FallingStone | null {
  const [side = 0, high = 3, late = 0, size = 0.2] = stones[index] ?? [];
  const since = seconds - beats.trembles - late;
  const y = high - 4.6 * since ** 2;
  if (since < 0 || y < -size) return null;
  return {
    x: mouth.x + aside.x * side - since * 0.5,
    y,
    z: mouth.z + aside.z * side,
    turn: since * (4 + index),
    size,
  };
}

/** The ones that reach the water between two moments. */
export function splashesBetween(before: number, now: number): readonly Point3[] {
  return stones.flatMap(([side, high, late]) => {
    const falls = beats.trembles + late + Math.sqrt(high / 4.6);
    return before < falls && now >= falls
      ? [{ x: mouth.x + aside.x * side - 0.4, y: 0, z: mouth.z + aside.z * side }]
      : [];
  });
}

export interface Bat extends Point3 {
  readonly turn: number;
  /** From -1, with its wings down, to 1. */
  readonly wings: number;
  readonly size: number;
}
export const batsCount = 22;

/** Who slept there. They go before the bow, over whoever is looking, and one by one. Null when they are not in the air. */
export function batAt(seconds: number, index: number): Bat | null {
  const own = (index * 0.618) % 1;
  const since = seconds - beats.trembles - 0.9 - own * 2.1;
  if (since < 0 || since > 4.2) return null;
  const fast = 4.6 + own * 2.4;
  const out = since * fast;
  const wide = ((index * 0.37) % 1) - 0.5;
  // Along the way of the ship, opening like a fan and going up
  const along = { x: -0.964, z: 0.267 };
  const side = wide * (1.1 + out * 0.42) + Math.sin(since * 5 + index) * 0.22;
  return {
    x: inside.x + along.x * out - along.z * side,
    y:
      1.35 +
      ((index * 0.71) % 1) * 0.7 +
      out * (0.07 + own * 0.16) +
      Math.sin(since * 7 + index) * 0.12,
    z: inside.z + along.z * out + along.x * -side,
    turn: Math.atan2(-along.z, along.x) + wide * 0.5,
    wings: Math.sin(since * 26 + index * 2),
    size: Math.min(1, since * 3) * (0.16 + own * 0.08),
  };
}

/** Metres between the middle of two boats. */
const room = 4;
/** Whether nobody is going to be in its way, if it leaves now. */
export function isSeaFree(boatsIn: WhoIsIn): boolean {
  for (let seconds = beats.comesOut; seconds < galleonTakes; seconds += 0.5) {
    const { x, z } = sailsAt(seconds);
    if (boatsIn(seconds).some((boat) => Math.hypot(boat.x - x, boat.z - z) < room)) return false;
  }
  return true;
}

/** Where it will be for the others, so many seconds after it began. Nobody, while it is in the cave and once it has gone. */
export const sailing =
  (since: number): WhoIsIn =>
  (seconds) => {
    const then = since + seconds;
    return then >= beats.comesOut && then < galleonTakes ? [{ ...sailsAt(then), wide: 2.4 }] : [];
  };

/** From where to where, as the camera of the map says it. */
function lookFrom(eye: Point3, at: Point3): CameraView {
  const { x, y, z } = add(eye, at, -1);
  const distance = lengthOf({ x, y, z });
  return { ...at, distance, azimuth: Math.atan2(x, z), elevation: Math.asin(y / distance) };
}

/** Through the hole: the eye, the coin and the lighthouse are on the same line. */
function throughTheCoin(seconds: number, isTall: boolean): Shot {
  const hole = { ...doubloon, y: doubloon.y - lowestHole };
  const line = add(lamp, hole, -1);
  const far = lengthOf(line);
  const comes = smoothstep(0, beats.trembles + 0.4, seconds);
  // Never under a metre: from nearer than that this camera sees nothing. The lens does the rest
  const back = (isTall ? 3.4 : 2.7) - comes * (isTall ? 1.9 : 1.3);
  const eye = add(hole, line, -back / far);
  // A bit to one side at the beginning, for the coin to be a coin before being a window
  const from = add(eye, { x: 0.7 * (1 - comes), y: 0.3 * (1 - comes), z: -0.9 * (1 - comes) });
  return {
    view: lookFrom(from, add(hole, line, 0.3 / far)),
    zoom: 1 + comes ** 2 * (isTall ? 1.5 : 1.6),
  };
}

/**
 * In a rowing boat, in front of the mouth and almost in its way. The cave lights up, the bow comes out over whoever
 * looks, and they turn round to see it go by.
 */
function underItsBow(seconds: number, isTall: boolean): Shot {
  const back = smoothstep(beats.trembles, beats.opensSails, seconds);
  const eye = {
    x: (isTall ? -44.6 : -42) - back * 1.4,
    y: 1.02 + Math.sin(seconds * 1.6) * 0.05,
    z: (isTall ? 26.1 : 26.7) - back * 0.35,
  };
  const shakes =
    smoothstep(beats.trembles, beats.comesOut - 1, seconds) *
    (1 - smoothstep(beats.comesOut, beats.comesOut + 1.2, seconds)) *
    0.035;
  const ship = sailsAt(seconds);
  const follows = smoothstep(beats.comesOut, beats.opensSails, seconds);
  const goesBy = smoothstep(beats.opensSails + 0.6, beats.alongside, seconds);
  // First what is in the dark, then its bow, and at last what is over it: the sails, that are opening
  const at = mix(
    { x: -33.4, y: 1.75, z: 27 },
    onBoard(ship, 1.5 - goesBy * 2.2, 1.5 + goesBy * 0.5, 0),
    follows,
  );
  return {
    view: lookFrom(
      add(eye, { x: 0, y: Math.sin(seconds * 41) * shakes, z: Math.sin(seconds * 33) * shakes }),
      at,
    ),
    zoom: 1.32 - follows * 0.32,
  };
}

/** Next to it, from its bow to its stern: who works there, what they are taking with them, and who holds the wheel. */
function alongside(seconds: number, isTall: boolean): Shot {
  const ship = sailsAt(seconds);
  const part = smoothstep(beats.alongside - 0.6, beats.leaves - 0.4, seconds);
  const eye = onBoard(ship, 2.7 - part * 5.4, 2.75 - part * 0.6, isTall ? 6.2 : 4.1);
  return { view: lookFrom(eye, onBoard(ship, 0.85 - part * 2.2, 1.25 + part * 0.2, 0)), zoom: 1 };
}

/** It goes to where the sun is, and says goodbye with all its guns. The camera stays, as whoever is on the shore. */
function intoTheSunset(seconds: number, { isTall }: Screen): Shot {
  const part = smoothstep(beats.leaves, beats.ends, seconds);
  // From here, the ship ends in front of the sun: `sunAt` says where it goes down
  const eye = mix({ x: -57, y: 1.9, z: 36 }, { x: -55.6, y: 3, z: 38 }, part);
  const { x, z } = sailsAt(seconds);
  const ship = { x, y: 2.1 + part * 1.4, z };
  return { view: lookFrom(eye, ship), zoom: isTall ? 1.5 + part * 1.2 : 1.9 + part * 1.3 };
}

/** What the camera sees at each moment. Null when it is over. */
export function galleonShot(seconds: number, screen: Screen): Shot | null {
  if (seconds > beats.ends) return null;
  if (seconds < beats.trembles + 0.6) return throughTheCoin(seconds, screen.isTall);
  if (seconds < beats.alongside) return underItsBow(seconds, screen.isTall);
  if (seconds < beats.leaves) return alongside(seconds, screen.isTall);
  return intoTheSunset(seconds, screen);
}
