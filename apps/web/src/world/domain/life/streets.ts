import { createRoute, type Route } from './route.ts';

/** Where everything with wheels goes, in centimetres: `public/world/routes.json`. */
export interface Roads {
  readonly cars: readonly {
    readonly many: number;
    readonly speed: number;
    readonly points: readonly number[];
  }[];
  readonly bus: { readonly stops: readonly number[]; readonly points: readonly number[] };
  readonly trucks: { readonly points: readonly number[] };
  readonly van: { readonly points: readonly number[] };
}

/** From its middle to its nose and to its side, in metres. As the models have them. */
export const bodies = {
  car: { long: 0.45, wide: 0.245 },
  van: { long: 0.71, wide: 0.325 },
  bus: { long: 0.97, wide: 0.375 },
  truck: { long: 0.96, wide: 0.25 },
} as const;
export type Wheels = keyof typeof bodies;

/**
 * The roundabouts, where the ways turn, and how many fit in each one. Who is inside goes first, as the code says, and
 * nobody goes in when it is full: a ring where each one waits for the next one is a ring where everybody waits.
 */
const roundabouts = [
  { x: 31.59, z: -47.21, radius: 2.2, holds: 4 },
  { x: 14.6, z: 23.39, radius: 2.21, holds: 4 },
  { x: 17.37, z: -4.2, radius: 2.01, holds: 3 },
  { x: -6.15, z: 45.79, radius: 1.92, holds: 3 },
  { x: 20.82, z: 10.2, radius: 2.03, holds: 3 },
  { x: -24.61, z: -16.22, radius: 1.77, holds: 3 },
  { x: -22.84, z: 60.86, radius: 1.44, holds: 2 },
  { x: -40.01, z: 2.62, radius: 1.31, holds: 2 },
] as const;
export type Roundabout = (typeof roundabouts)[number];
/**
 * Where somebody comes into the street of others, or crosses it, and who. The cars of Frades turn to their left to go
 * home, and at the other end of their road they come into the one of A Coruña, as the van does. The bus crosses the
 * village.
 */
const giveWay = [
  { x: 20, z: -18.6, radius: 1.7, who: [7] },
  { x: 24.3, z: -32.3, radius: 1.9, who: [7, 'van'] },
  { x: 48.9, z: -7.6, radius: 1.5, who: ['bus'] },
] as const satisfies readonly (GiveWay & { readonly who: readonly (number | Wheels)[] })[];
export interface GiveWay {
  readonly x: number;
  readonly z: number;
  readonly radius: number;
}
/** From its lane to its edge, in metres. */
export const edge = 0.45;
/** The ways are looked at so often that they are measured once: a point in each one of these, in metres. */
export const step = 0.15;
/** Who comes the other way is on its own lane from here on, in metres to a side. The big ones move over. */
export const ownLane = 0.43;

/** A way and all its points: x and z, one after another. */
export interface Way {
  readonly way: Route;
  readonly points: Float32Array;
  /** Where it goes against others in the same lane, and waits until nobody comes. */
  readonly narrows: Narrow[];
  /** And where others do it against this one: it goes first, but not over who is already there. */
  readonly mouths: Mouth[];
  /** Where it comes into the street of somebody else. */
  readonly givesWay: readonly GiveWay[];
  /** Each time that it goes through a roundabout: from the door where it waits to where it goes out. */
  readonly rounds: Visit[];
}
export interface Visit extends Stretch {
  readonly round: Roundabout;
}
/** A piece of a way, from one of its metres to another. */
export interface Stretch {
  readonly from: number;
  readonly to: number;
}
/** The beginning of a narrow piece of road for who goes first, and where it is the same one for who waits. */
export interface Mouth {
  readonly from: number;
  readonly other: Way;
  readonly there: Stretch;
}
export interface Narrow extends Stretch {
  /** The one that goes first, and where it is the same piece of road for it. */
  readonly first: Way;
  readonly there: Stretch;
}

const pointsOf = (way: Route): Float32Array => {
  const count = Math.max(1, Math.round(way.length / step));
  const points = new Float32Array(count * 2);
  for (let index = 0; index < count; index++) {
    const { x, z } = way.place((index / count) * way.length);
    points[index * 2] = x;
    points[index * 2 + 1] = z;
  }
  return points;
};

/** Which of its points is so many metres from the beginning of a way. */
export function pointAt({ points, way }: Way, metres: number): number {
  const count = points.length / 2;
  const index = Math.round((metres / way.length) * count) % count;
  return index < 0 ? index + count : index;
}

/** How far to a side of a way another one is, and whether it goes against it. */
export function facingOf(one: Way, metres: number, other: Way, there: number) {
  const [here, next] = [pointAt(one, metres) * 2, pointAt(one, metres + step * 2) * 2];
  const [at, then] = [pointAt(other, there) * 2, pointAt(other, there + step * 2) * 2];
  const [x, z] = [one.points[here] ?? 0, one.points[here + 1] ?? 0];
  const [goesX, goesZ] = [(one.points[next] ?? 0) - x, (one.points[next + 1] ?? 0) - z];
  const [atX, atZ] = [other.points[at] ?? 0, other.points[at + 1] ?? 0];
  const [comesX, comesZ] = [(other.points[then] ?? 0) - atX, (other.points[then + 1] ?? 0) - atZ];
  const [dx, dz] = [atX - x, atZ - z];
  const along = goesX * comesX + goesZ * comesZ;
  const lengths = Math.hypot(goesX, goesZ) * Math.hypot(comesX, comesZ) || 1;
  return {
    side: Math.abs(dx * goesZ - dz * goesX) / (Math.hypot(goesX, goesZ) || 1),
    comes: along < -0.5 * lengths,
  };
}

/** Whether a point of a way is so near a round piece of road. */
export function isIn(one: Way, metres: number, { x, z, radius }: GiveWay, near = 0): boolean {
  const here = pointAt(one, metres) * 2;
  const [dx, dz] = [(one.points[here] ?? 0) - x, (one.points[here + 1] ?? 0) - z];
  return dx * dx + dz * dz < (radius + near) ** 2;
}
/** From one of the metres of a way to another one, always forward. */
export const forward = ({ way }: Way, from: number, to: number) =>
  (((to - from) % way.length) + way.length) % way.length;
export const isOn = (way: Way, metres: number, { from, to }: Stretch) =>
  forward(way, from, metres) <= forward(way, from, to);

/** A point of one of the ways: whose it is, and which one of its points. */
interface Spot {
  readonly whose: number;
  readonly index: number;
}
/** All the points, by the square metre where they are: to know who goes by a place without asking everybody. */
type Ground = ReadonlyMap<number, readonly Spot[]>;
/** More metres than the map has from side to side. */
const wide = 1024;
/** The number of a square metre. The ones round it are one more and one less, and a whole row more and less. */
const squareOf = (x: number, z: number) =>
  (Math.floor(x) + wide / 2) * wide + Math.floor(z) + wide / 2;
/** The square of a point and the ones round it, from the west to the east. */
const aroundIt = [-1, 0, 1].flatMap((east) => [-1, 0, 1].map((south) => east * wide + south));

function groundOf(ways: readonly Way[]): Ground {
  const ground = new Map<number, Spot[]>();
  for (const [whose, { points }] of ways.entries()) {
    for (let index = 0; index * 2 < points.length; index++) {
      const square = squareOf(points[index * 2] ?? 0, points[index * 2 + 1] ?? 0);
      const spots = ground.get(square);
      if (spots) spots.push({ whose, index });
      else ground.set(square, [{ whose, index }]);
    }
  }
  return ground;
}
/** In metres from the beginning of its way. */
const metresOf = ({ points, way }: Way, index: number) =>
  (index / (points.length / 2)) * way.length;

/** Two that wait at two doors, or one that waits and one that goes by, have so much between them. In metres. */
const apart = 0.62;
/** Nobody waits farther than this from a roundabout. */
const farthestDoor = 4.5;
/** Whether somebody else goes by where a way would wait. */
function isOnTheWay(ways: readonly Way[], ground: Ground, whose: number, door: number): boolean {
  const one = ways[whose];
  if (!one) return false;
  const here = pointAt(one, door) * 2;
  const [x, z] = [one.points[here] ?? 0, one.points[here + 1] ?? 0];
  const square = squareOf(x, z);
  return aroundIt.some((next) =>
    ground.get(square + next)?.some((spot) => {
      const other = ways[spot.whose];
      if (!other || spot.whose === whose) return false;
      const [atX, atZ] = [other.points[spot.index * 2] ?? 0, other.points[spot.index * 2 + 1] ?? 0];
      if ((atX - x) ** 2 + (atZ - z) ** 2 > apart * apart) return false;
      const { side, comes } = facingOf(one, door, other, metresOf(other, spot.index));
      // Along the same lane they come one after the other
      return comes || side > 0.2;
    }),
  );
}
/** Where a way waits to go into a roundabout: near it, and not on the lane of anybody else. */
function doorOf(isTaken: (door: number) => boolean, goesIn: number): number {
  for (let back = 0.5; back < farthestDoor; back += step)
    if (!isTaken(goesIn - back)) return goesIn - back;
  return goesIn - 0.95;
}
/** Each time that a way goes through one of the roundabouts. */
function visitsOf(one: Way, isTaken: (door: number) => boolean): Visit[] {
  const visits: Visit[] = [];
  for (const round of roundabouts) {
    let from: number | null = null;
    let wasInside = false;
    // One turn, and a bit more: it may begin inside of one
    for (let metres = 0; metres < one.way.length * 1.5; metres += step) {
      const isInside = isIn(one, metres, round, edge);
      if (isInside && metres > 0 && !wasInside) from = metres;
      wasInside = isInside;
      if (isInside || from === null) continue;
      if (from < one.way.length) visits.push({ from: doorOf(isTaken, from), to: metres, round });
      from = null;
    }
  }
  return visits;
}

/** Who waits for a narrow piece does it out of the lane of who comes, in metres. */
const waitsBefore = 2;
/** Shorter than this it is a crossing, and whoever comes first goes first. In metres. */
const crossing = 1.6;
/** How far a point of a way may be from another one to be on the same piece of road, in metres. */
const together = 0.6;
/** One point of a way where another one comes against it in the same lane: the metres of each one. */
interface Meeting {
  readonly here: number;
  readonly there: number;
}
/** Where a way meets, in the same lane, each one of the ones that go before it. */
function meetingsOf(
  ways: readonly Way[],
  ground: Ground,
  whose: number,
): ReadonlyMap<number, Meeting[]> {
  const meetings = new Map<number, Meeting[]>();
  const one = ways[whose];
  if (!one) return meetings;
  const known = new Set<number>();
  for (let here = 0; here < one.way.length; here += step * 2) {
    const at = pointAt(one, here) * 2;
    const [x, z] = [one.points[at] ?? 0, one.points[at + 1] ?? 0];
    const square = squareOf(x, z);
    known.clear();
    for (const next of aroundIt)
      for (const spot of ground.get(square + next) ?? []) {
        // Every other point is enough
        if (spot.whose >= whose || spot.index % 2 > 0 || known.has(spot.whose)) continue;
        const first = ways[spot.whose];
        if (!first) continue;
        const dx = (first.points[spot.index * 2] ?? 0) - x;
        const dz = (first.points[spot.index * 2 + 1] ?? 0) - z;
        if (dx * dx + dz * dz >= together * together) continue;
        const there = metresOf(first, spot.index);
        const { side, comes } = facingOf(one, here, first, there);
        if (!comes || side >= ownLane) continue;
        known.add(spot.whose);
        const own = meetings.get(spot.whose);
        if (own) own.push({ here, there });
        else meetings.set(spot.whose, [{ here, there }]);
      }
  }
  return meetings;
}
/** Pieces of a way where another one comes against it in the same lane. */
function narrowsOf(found: readonly Meeting[], first: Way): Narrow[] {
  const runs: Meeting[][] = [];
  for (const spot of found) {
    const run = runs.at(-1);
    if (run && spot.here - (run.at(-1)?.here ?? 0) < 1.5) run.push(spot);
    else runs.push([spot]);
  }
  return runs.flatMap((run) => {
    const [begins, ends] = [run[0], run.at(-1)];
    if (!begins || !ends || ends.here - begins.here < crossing) return [];
    // It comes the other way: where one begins the other one ends
    const from = begins.here - waitsBefore;
    return [{ from, to: ends.here, first, there: { from: ends.there, to: begins.there } }];
  });
}

function wayOf(points: readonly number[], street: number | Wheels): Way {
  const way = createRoute(points, true);
  const givesWay = giveWay.filter(({ who }) => who.some((one) => one === street));
  return { way, points: pointsOf(way), narrows: [], mouths: [], givesWay, rounds: [] };
}

/** All the ways of the map, with where each one waits for the others. */
export function layStreets({ cars, bus, trucks, van }: Roads) {
  const streets = cars.map(({ points }, street) => wayOf(points, street));
  const line = wayOf(bus.points, 'bus');
  const delivery = wayOf(van.points, 'van');
  const cargo = wayOf(trucks.points, 'truck');
  // The smallest streets wait for the big ones, and every car for what is bigger than it
  const all = [cargo, delivery, line, ...streets];
  const ground = groundOf(all);
  for (const [index, one] of all.entries()) {
    const meetings = meetingsOf(all, ground, index);
    for (const [whose, first] of all.slice(0, index).entries()) {
      for (const narrow of narrowsOf(meetings.get(whose) ?? [], first)) {
        one.narrows.push(narrow);
        const { from, to, there } = narrow;
        // Who waits is not in it yet
        first.mouths.push({
          from: there.from,
          other: one,
          there: { from: from + waitsBefore, to },
        });
      }
    }
    one.rounds.push(...visitsOf(one, (door) => isOnTheWay(all, ground, index, door)));
  }
  return { streets, line, delivery, cargo };
}
