import type { Point3 } from '../camera.ts';
import { smoothstep } from '../entrance/timeline.ts';
import { mix } from '../vector.ts';
import { cowsInTheWay } from './herd.ts';
import { smoothRoute } from './smooth-route.ts';

/** Where the four bikes lie, next to the gate of the hillfort, and which way each one fell. */
export const parkedBikes = [
  { x: -23.35, y: 4.16, z: 20.25, turn: 0.5, falls: 1 },
  { x: -22.1, y: 4.17, z: 20.05, turn: 2.5, falls: -1 },
  { x: -22.95, y: 4.15, z: 21.45, turn: -0.5, falls: -1 },
  { x: -21.55, y: 4.16, z: 21.35, turn: 1.3, falls: 1 },
] as const;
export const bikesPlace: Point3 = { x: -22.5, y: 4.4, z: 20.8 };

/** Down the road, over the cows, round the lighthouse, across the moon and back home. */
const way = smoothRoute(
  [
    [-22.9, 4.05, 20.1],
    [-23.75, 3.95, 18.9],
    [-23.7, 3.74, 17.6],
    [-23.16, 3.5, 16.57],
    [-22.06, 3.13, 15.42],
    [-20.2, 2.66, 14.32],
    [-18.62, 2.31, 13.39],
    [-17.38, 2.16, 12.39],
    [-16.2, 2.16, 11.05],
    [-15.25, 2.38, 9.51],
    [-14.7, 2.75, 8.1],
    [-14.25, 4.75, 6.3],
    [-13.85, 6.7, 4.2],
    [-14, 7.9, 1.2],
    [-17, 10.4, -3.8],
    [-23.4, 12.6, -8],
    [-33, 13.8, -9.6],
    [-45, 14.2, -8.8],
    [-57, 14.4, -5.4],
    [-65.4, 14.6, 2.8],
    [-67.8, 14.8, 13],
    [-64.6, 14.6, 24],
    [-57, 14.2, 31.4],
    [-47, 14, 34],
    [-38, 13.6, 33],
    [-31.4, 12.6, 29.6],
    [-26.6, 10.6, 25.6],
    [-23.6, 7.2, 23],
    [-23, 4.12, 20.4],
  ],
  false,
);

/** The metres of the way where something happens. */
function metresBy(x: number, z: number): number {
  let [best, nearest] = [0, Infinity];
  for (let metres = 0; metres <= way.length; metres += 0.25) {
    const here = way.at(metres);
    const away = Math.hypot(here.x - x, here.z - z);
    if (away < nearest) [best, nearest] = [metres, away];
  }
  return best;
}
export const marks = {
  takesOff: metresBy(-14.6, 7.9),
  overCows: metresBy(-13.85, 4.2),
  moonFrom: metresBy(-57, 31.4),
  moon: metresBy(-47, 34),
  moonTo: metresBy(-36, 32.4),
  home: way.length,
} as const;

/** Metres between one and the next. */
const apart = 2.1;

/** From the hut of the hillfort to where each one gets on. */
const fromHut = [
  [-26.9, 19.15],
  [-26.05, 19.05],
  [-25.3, 18.72],
  [-24.5, 18.75],
] as const;
/** Metres per second of who runs, and of who goes home. */
const runs = 3.3;
const between = 0.26;
const getsOn = 0.55;
const starts = 0.5;

const paths = parkedBikes.map(({ x, z }, index) =>
  smoothRoute(
    [...fromHut, [-23.95, 19 + index * 0.1], [x, z]].map(([east = 0, south = 0]) => [
      east,
      0,
      south,
    ]),
    false,
    0.2,
  ),
);
const longest = Math.max(
  ...paths.map(({ length }, index) => starts + index * between + length / runs),
);
/** Everybody is on their bike. */
export const setsOff = longest + getsOn + 0.1;

/** How fast the first one goes, at so many metres: he brakes for the moon, as anybody would. */
function paceAt(metres: number): number {
  const { takesOff, moonFrom, moonTo, home } = marks;
  const road = 1.5 + 3.4 * smoothstep(0, 6, metres);
  const air =
    road +
    1.3 * smoothstep(takesOff - 1, takesOff + 3, metres) +
    4.3 * smoothstep(takesOff + 5, takesOff + 20, metres);
  const [inMoon, after] = [
    smoothstep(moonFrom - 7, moonFrom + 3, metres),
    smoothstep(moonTo, moonTo + 6, metres),
  ];
  const slow = air + (4.1 - air) * inMoon;
  const back = slow + (6.6 - slow) * after;
  // The last ones still have to arrive when the first one has stopped
  return metres < home ? Math.min(back, Math.max(1.5, (home - metres) * 1.1 + 0.4)) : 3.2;
}

/** How many metres have gone at each instant, from the pace. */
const each = 1 / 30;
const walked = [0];
while ((walked.at(-1) ?? 0) < marks.home + apart * parkedBikes.length) {
  const metres = walked.at(-1) ?? 0;
  walked.push(metres + paceAt(metres) * each);
}
const rideTakes = (walked.length - 1) * each;
export const metresAt = (seconds: number): number => {
  const step = Math.min(walked.length - 1, Math.max(0, (seconds - setsOff) / each));
  const [low, high] = [walked[Math.floor(step)] ?? 0, walked[Math.ceil(step)] ?? 0];
  return low + (high - low) * (step % 1);
};
/** The second when the first one goes by there. */
export const secondOf = (metres: number): number =>
  setsOff +
  Math.max(
    0,
    walked.findIndex((one) => one >= metres),
  ) *
    each;

/** The farewell: when it begins, and what happens at each second of it. */
export const farewell = setsOff + rideTakes;
export const goodbye = { lit: 1, rises: 1.7, inside: 4.4, out: 4.9, waves: 7.4 } as const;
const hoverAt: Point3 = { x: -23.1, y: 9.1, z: 20 };
const goesBack = paths.map(({ length }) => length / runs);
export const rideTakesAll =
  farewell + goodbye.waves + Math.max(...goesBack) + between * parkedBikes.length + 0.2;

const turnBetween = (from: number, to: number) =>
  Math.atan2(Math.sin(to - from), Math.cos(to - from));

export interface BikePose extends Point3 {
  readonly turn: number;
  readonly climb: number;
  /** To the side of the curve. */
  readonly lean: number;
  /** From 0, on the ground, to 1, on its wheels. */
  readonly stands: number;
  readonly metres: number;
  /** How much it flies, from 0 to 1. */
  readonly flies: number;
}

/** One of the four, so many seconds after somebody touched them. */
export function bikeAt(seconds: number, index: number): BikePose {
  const home = parkedBikes[index] ?? parkedBikes[0];
  const metres = Math.min(way.length, Math.max(0, metresAt(seconds) - index * apart));
  const here = way.at(metres);
  // From where it fell to the way, and from the way to where it falls
  const away =
    smoothstep(0, 2.6, metres) *
    (1 - smoothstep(way.length - 3.5 - index * 1.8, way.length, metres));
  const flies =
    smoothstep(marks.takesOff, marks.takesOff + 5, metres) *
    (1 - smoothstep(way.length - 7, way.length - 1.5, metres));
  const mounted = starts + index * between + (paths[index]?.length ?? 0) / runs;
  const since = seconds - farewell - (index === 0 ? goodbye.out : 0.9 + index * 0.16);
  const falls = Math.min(1, Math.max(0, since / 0.45));
  const [before, after] = [way.at(metres - 1.6).turn, way.at(metres + 1.6).turn];
  // Two by two, and nobody as still as if they went on a rail
  const aside = (index % 2 === 0 ? -1 : 1) * 0.42 * flies;
  const bobs = Math.sin(seconds * 1.6 + index * 1.9) * 0.14 * flies;
  return {
    x: home.x + (here.x + Math.sin(here.turn) * aside - home.x) * away,
    y: home.y + (here.y - home.y) * away + bobs,
    z: home.z + (here.z + Math.cos(here.turn) * aside - home.z) * away,
    turn: home.turn + turnBetween(home.turn, here.turn) * away,
    climb: here.climb * away * 0.85 + Math.sin(seconds * 1.7 + index * 1.4) * 0.05 * flies,
    lean: Math.max(-0.5, Math.min(0.5, turnBetween(before, after) * 1.1)) * away,
    // It gets to the ground faster and faster
    stands: smoothstep(mounted - 0.25, mounted + 0.3, seconds) * (1 - falls ** 2),
    metres,
    flies,
  };
}

export interface RiderPose {
  /** On the ground: where, and towards where they look. */
  readonly x: number;
  readonly z: number;
  readonly turn: number;
  /** From 0, on foot, to 1, on the bike. */
  readonly mounted: number;
  /** Metres that they have run, and from 0 to 1 how much. */
  readonly run: number;
  readonly effort: number;
  /** Saying goodbye with a hand. */
  readonly waves: number;
}

/** Who rides each one. Null while they are at home. */
export function riderAt(seconds: number, index: number): RiderPose | null {
  const path = paths[index];
  const home = parkedBikes[index];
  if (!path || !home) return null;
  const leaves = starts + index * between;
  const isGoing = seconds > farewell;
  const goes = farewell + goodbye.waves + index * between;
  const run = isGoing
    ? path.length - Math.max(0, seconds - goes) * runs
    : Math.max(0, seconds - leaves) * runs;
  if (seconds < leaves || run < 0) return null;
  const metres = Math.min(path.length, run);
  const here = path.at(metres);
  const isRunning = run < path.length;
  const arrives = leaves + path.length / runs;
  const off = farewell + (index === 0 ? 0.35 : 0.2) + index * 0.12;
  const mounted = isGoing
    ? 1 - smoothstep(off, off + 0.6, seconds)
    : smoothstep(arrives, arrives + getsOn, seconds);
  // The route says where the front of a car goes, and people look out of its side
  const ahead = here.turn + Math.PI / 2 + (isGoing ? Math.PI : 0);
  const toSaucer = Math.atan2(hoverAt.x - 0.2 - here.x, hoverAt.z - here.z);
  const since = seconds - farewell;
  return {
    x: here.x,
    z: here.z,
    turn: isRunning || !isGoing ? ahead : toSaucer,
    mounted,
    run: metres,
    effort: isRunning ? 1 : 0,
    waves:
      smoothstep(2 + index * 0.15, 2.6 + index * 0.15, since) * (1 - smoothstep(6.9, 7.3, since)),
  };
}

export interface GuestPose {
  /** Under the cloth until they fly. After the farewell there is nobody. */
  readonly is: 'covered' | 'looking' | 'rising' | 'gone';
  /** From the basket, 0, to the saucer, 1. */
  readonly rises: number;
  /** The light that beats inside. */
  readonly beats: number;
}

export const heartbeat = (seconds: number): number => {
  const beat = (late: number) => Math.max(0, Math.sin(seconds * 2.6 - late)) ** 6;
  return 0.45 + 0.55 * (beat(0) + 0.6 * beat(0.75));
};

export function guestAt(seconds: number): GuestPose {
  const since = seconds - farewell;
  const beats = heartbeat(seconds);
  if (since > goodbye.inside) return { is: 'gone', rises: 1, beats: 0 };
  if (since > goodbye.rises - 0.2) {
    const rises = smoothstep(goodbye.rises, goodbye.inside, since) ** 1.5;
    return { is: 'rising', rises, beats: beats * (1 + rises) };
  }
  const isLooking = metresAt(seconds) > marks.takesOff + 8;
  return { is: isLooking ? 'looking' : 'covered', rises: 0, beats };
}

/** Towards where they look while they go up: to the camera, that is on that side. 0 is to the south. */
export const looksBack = 2.15;

/** Where they are on their way up, more or less: the basket is ahead of the bike. */
export function guestPlace(seconds: number): Point3 {
  const { x, y, z, turn } = bikeAt(farewell, 0);
  const basket = { x: x + Math.cos(turn) * 0.41, y: y + 0.6, z: z - Math.sin(turn) * 0.41 };
  return mix(basket, { ...hoverAt, y: hoverAt.y - 0.4 }, guestAt(seconds).rises);
}

export interface HoverPose extends Point3 {
  readonly beam: number;
}

const comes = 5.5;
const leaves = 2.6;
/** The one that comes to pick somebody up. Null when it is not there. */
export function pickUpAt(seconds: number): HoverPose | null {
  const since = seconds - farewell;
  if (since < 0.6 - comes || since > goodbye.out + leaves) return null;
  const arrives = 1 - (1 - Math.min(1, (since + comes - 0.6) / comes)) ** 3;
  const goes = Math.max(0, (since - goodbye.out) / leaves) ** 3;
  return {
    x: hoverAt.x + (1 - arrives) * -30 + goes * 60,
    y: hoverAt.y + (1 - arrives) * 26 + goes * 46,
    z: hoverAt.z + (1 - arrives) * 34 + goes * -30,
    beam:
      smoothstep(goodbye.lit, goodbye.rises, since) *
      (1 - smoothstep(goodbye.inside, goodbye.out, since)),
  };
}

/** Who comes to pick somebody up is heard before being seen, and then the light sings while it takes them. */
export const pickUpSounds = [
  { at: farewell - 3.4, what: 'saucer' },
  { at: farewell + goodbye.lit, what: 'beam' },
] as const;

/**
 * How far on the road the cows are: they go, stay in the way, and come back when nobody is left. They
 * let the cars that were already on the road go first.
 */
export function cowsOnTheRoad(seconds: number): number {
  const passed = secondOf(marks.takesOff + 16);
  return (
    smoothstep(setsOff - 0.6, setsOff + 2.8, seconds) *
    (1 - smoothstep(passed, passed + 8, seconds))
  );
}

/** Where a car has to wait meanwhile. */
const gate: Point3 = { x: -24.2, y: 3.7, z: 16.9 };
export function onTheRoad(seconds: number): readonly Point3[] {
  const isRiding = seconds > 0 && seconds < secondOf(marks.takesOff + 8);
  return [...(isRiding ? [gate] : []), ...cowsInTheWay(cowsOnTheRoad(seconds))];
}

/** Somebody that flies better than them, next to the first one from the river to the moon. */
export function escortAt(seconds: number): number {
  const [comesAt, goesAt] = [secondOf(marks.takesOff + 5), secondOf(marks.home - 12)];
  return (
    smoothstep(comesAt, comesAt + 4, seconds) * (1 - smoothstep(goesAt, goesAt + 2.5, seconds))
  );
}

/** What is said, and the second of each thing. The first one is what is read without the ride. */
export const lines = [
  0.3,
  secondOf(marks.takesOff - 6.4),
  secondOf(marks.takesOff - 0.4),
  farewell + goodbye.rises,
  farewell + goodbye.out + 0.7,
] as const;
