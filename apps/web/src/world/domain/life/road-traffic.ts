import type { Point3 } from '../camera.ts';
import { createBus } from './bus.ts';
import type { Route } from './route.ts';
import {
  bodies,
  edge,
  facingOf,
  forward,
  type GiveWay,
  isIn,
  isOn,
  layStreets,
  type Narrow,
  ownLane,
  pointAt,
  type Roads,
  type Roundabout,
  step,
  type Way,
  type Wheels,
} from './streets.ts';

export interface Vehicle {
  readonly kind: Wheels;
  readonly way: Route;
  readonly metres: number;
  /** How much it goes to its right, in metres: two of the big ones that meet make room for each other. */
  readonly aside: number;
}

export interface RoadTraffic {
  /** Cars first, and then the bus, the van and the trucks. */
  readonly vehicles: readonly Vehicle[];
  /** Everybody goes on, and nobody through anybody. `people` are on the road without a car. */
  ride(elapsed: number, people?: readonly Pick<Point3, 'x' | 'z'>[]): void;
}

/** How much room each one leaves for who overtakes, in metres: what is wide goes onto the grass, and there is some at both sides. */
const overtaken = { car: 0.34, heavy: 1 } as const;
/** How far to its right somebody goes, with somebody faster so many metres away. */
export const letsPass = (kind: Wheels, away: number): number =>
  overtaken[kind === 'car' ? 'car' : 'heavy'] * (1 - Math.min(1, Math.max(0, (away - 2.4) / 4)));

/** How often everybody looks at the road, in seconds. In between nobody goes farther than what they saw. */
const looksEvery = 1 / 12;
/** Who is farther than this is nobody's business, in metres. */
const farAway = 11;
/** What is seen of the road, at the least and at the most. */
const seesFrom = 0.9;
const seesTo = 2.4;
const brakes = 2.4;
/** Between two noses that wait. */
const gap = 0.24;
/** Between two that go side by side. */
const between = 0.05;
/** From so far two that meet begin to make room, and how fast they do it. */
const meets = 4.4;
const movesOver = 4;
/** Somebody on their feet, or lying on the road. */
const person = 0.42;
/** Who cannot go on leaves this much of the road for the rest, in metres. */
const leaves = 0.7;
/** Who goes out of a narrow piece is out of it when its tail is, in metres. */
const pressed = 1.2;
/** Two that wait for each other would wait for ever. After so many seconds one of them goes back a bit, and slowly. */
const patience = 45;
const goesBack = { metres: 1.2, speed: 0.5 } as const;
/** Who is inside and gets to the door before going these metres goes by first. And how far in the way goes who comes in. */
const goesBy = 5.5;
const comesIn = 2.4;
/** The same for who comes into a street: they come faster, and there may be two lanes to cross. */
const goesByStreet = 7;
const comesIntoStreet = 3.4;

interface Driver extends Way {
  readonly kind: Wheels;
  /** The way that it shares with others. */
  readonly on: Way;
  readonly speed: number;
  metres: number;
  now: number;
  aside: number;
  /** How far it may go before it looks again. */
  free: number;
  /** How long it has been still behind somebody, in seconds, and how much it goes back for the other one to pass. */
  still: number;
  back: number;
  /** What it saw the last time: where it was, who was near, and how much room it has to make. */
  x: number;
  z: number;
  readonly nearby: Driver[];
  makesRoom: number;
  /** The roundabout where its nose is. */
  inside: Roundabout | null;
  /** How far ahead the road is its own. Zero until it has looked. */
  own: number;
}

/**
 * Whether a point of the way of one is where another one is, or where it is going to be. `ahead` is how much of what is
 * in front of the other one counts as its own.
 */
function isTaken(one: Driver, metres: number, other: Driver, ahead: number): boolean {
  const here = pointAt(one, metres) * 2;
  const [x, z] = [one.points[here] ?? 0, one.points[here + 1] ?? 0];
  const middle = pointAt(other, other.metres) * 2;
  const { long } = bodies[other.kind];
  const reach = long + ahead + 1;
  const [dx, dz] = [x - (other.points[middle] ?? 0), z - (other.points[middle + 1] ?? 0)];
  if (dx * dx + dz * dz > reach * reach) return false;
  const room = bodies[one.kind].wide + bodies[other.kind].wide + between;
  for (let far = -long; far <= long + ahead; far += step) {
    const at = pointAt(other, other.metres + far) * 2;
    if ((x - (other.points[at] ?? 0)) ** 2 + (z - (other.points[at + 1] ?? 0)) ** 2 > room * room)
      continue;
    const { side, comes } = facingOf(one, metres, other, other.metres + far);
    if (!comes || side < ownLane) return true;
  }
  return false;
}

/** In a narrow piece of road, or with its tail still in it. */
const isPressedAt = (one: Driver, metres: number) =>
  one.narrows.some(({ from, to }) => isOn(one, metres, { from, to: to + pressed }));

const roundAt = (one: Driver, metres: number) =>
  one.rounds.find((visit) => isOn(one, metres, visit))?.round ?? null;
const isInside = (one: Driver, round: Roundabout) =>
  one.inside === round || isIn(one, one.metres, round, edge);

/** Whether another one is about to go by where this one would go in, from its door on. */
function goesFirst(other: Driver, one: Driver, door: number, by: number, comes: number): boolean {
  // Who cannot go on is not about to go by
  if (other.now < 0.08 && other.free <= gap) return false;
  const nose = other.metres + bodies[other.kind].long;
  const room = bodies[one.kind].wide + bodies[other.kind].wide + between;
  const { long } = bodies[one.kind];
  for (let far = 0; far < by; far += step * 2) {
    const at = pointAt(other, nose + far) * 2;
    const [x, z] = [other.points[at] ?? 0, other.points[at + 1] ?? 0];
    // It comes behind this one, and it is the one that waits
    if ((x - one.x) ** 2 + (z - one.z) ** 2 < long * long) return false;
    for (let mine = 0; mine < comes; mine += step * 2) {
      const here = pointAt(one, door + mine) * 2;
      const [dx, dz] = [(one.points[here] ?? 0) - x, (one.points[here + 1] ?? 0) - z];
      if (dx * dx + dz * dz < room * room) return true;
    }
  }
  return false;
}
/** Whether who is at the door of a roundabout has to go on waiting: it is full, or somebody inside is about to go by. */
function waitsAt(round: Roundabout, one: Driver, door: number, isPressed: boolean): boolean {
  let many = 0;
  for (const other of one.nearby) if (isInside(other, round)) many += 1;
  if (many >= round.holds && !isPressed) return true;
  const by = isPressed ? goesBy / 2 : goesBy;
  return one.nearby.some(
    (other) => isInside(other, round) && goesFirst(other, one, door, by, comesIn),
  );
}
/** And who is about to come into the street of others. */
const waitsFor = (street: GiveWay, one: Driver, door: number) =>
  one.nearby.some(
    (other) =>
      !other.givesWay.includes(street) &&
      isIn(other, other.metres, street, goesByStreet) &&
      goesFirst(other, one, door, goesByStreet, comesIntoStreet),
  );

/** Whether somebody of another street is in a narrow piece, or will be before this one has gone through it. */
function isComing(
  one: Driver,
  { from, to, first, there }: Narrow,
  all: readonly Driver[],
): boolean {
  const takes = (to - from + bodies[one.kind].long * 2) / Math.max(1, one.speed) + 1;
  return all.some((other) => {
    if (other.on !== first) return false;
    const own = bodies[other.kind].long;
    const isThere = isOn(other, other.metres, { from: there.from - own, to: there.to + own });
    const arrives = forward(other, other.metres, there.from - own);
    return isThere || arrives / Math.max(1, other.speed || 2.6) < takes;
  });
}

/** How much one of the big ones has to move over for who comes the other way, or anybody for a big one. */
function roomFor(one: Driver): number {
  let most = 0;
  for (const other of one.nearby) {
    if (one.kind === 'car' && other.kind === 'car') continue;
    if ((one.x - other.x) ** 2 + (one.z - other.z) ** 2 > meets * meets) continue;
    const { side, comes } = facingOf(one, one.metres, other, other.metres);
    if (comes && side > ownLane)
      most = Math.max(most, bodies[one.kind].wide + bodies[other.kind].wide + between - side);
  }
  return most / 2;
}

/** How much road one of them has in front, and how much of it is its own from now on. */
function lookAhead(
  one: Driver,
  all: readonly Driver[],
  people: readonly Pick<Point3, 'x' | 'z'>[],
): void {
  const nose = one.metres + bodies[one.kind].long;
  // Who is in a narrow piece is in the way of everybody until it goes out of it: it goes in as soon as it fits
  const isPressed = isPressedAt(one, nose);
  const sees = Math.min(seesTo, seesFrom + (one.now * one.now) / (2 * brakes));
  const isInTheWay = (metres: number) => {
    const round = roundAt(one, metres);
    if (round && round !== one.inside && waitsAt(round, one, metres, isPressed)) return true;
    for (const street of one.givesWay)
      if (isIn(one, metres, street) && !isIn(one, nose, street) && waitsFor(street, one, metres))
        return true;
    const here = pointAt(one, metres) * 2;
    const [x, z] = [one.points[here] ?? 0, one.points[here + 1] ?? 0];
    if (people.some((who) => (who.x - x) ** 2 + (who.z - z) ** 2 < person * person)) return true;
    // Who goes first has already said how much of the road is its own. Of the rest, only where they are
    return one.nearby.some((other) => isTaken(one, metres, other, other.own));
  };
  let far = 0;
  while (far < sees && !isInTheWay(nose + far + step)) far += step;
  for (const narrow of one.narrows) {
    const left = forward(one, nose, narrow.from);
    if (left < far && isComing(one, narrow, all)) far = left;
  }
  for (const { from, other: way, there } of one.mouths) {
    const left = forward(one, nose, from - gap);
    const isThere = (other: Driver) => {
      const { long } = bodies[other.kind];
      return (
        other.on === way &&
        isOn(other, other.metres + long, { from: there.from, to: there.to + long * 2 + pressed })
      );
    };
    if (left < far && all.some(isThere)) far = left;
  }
  one.free = far;
  one.own = far < sees ? Math.max(0, far - leaves) : far;
}

/** Everybody says where they are, and who is near whom. */
function meet(all: readonly Driver[]): void {
  for (const one of all) {
    const here = pointAt(one, one.metres) * 2;
    one.x = one.points[here] ?? 0;
    one.z = one.points[here + 1] ?? 0;
    one.nearby.length = 0;
    one.own = 0;
    one.inside = roundAt(one, one.metres + bodies[one.kind].long);
  }
  for (let index = 0; index < all.length; index++) {
    const one = all[index];
    if (!one) continue;
    for (let next = index + 1; next < all.length; next++) {
      const other = all[next];
      if (!other || (one.x - other.x) ** 2 + (one.z - other.z) ** 2 > farAway * farAway) continue;
      one.nearby.push(other);
      other.nearby.push(one);
    }
  }
}

const driverOf = (kind: Wheels, on: Way, speed: number, from: number): Driver => ({
  ...on,
  on,
  kind,
  speed,
  metres: on.way.length * from,
  now: speed,
  aside: 0,
  free: 0,
  still: 0,
  back: 0,
  x: 0,
  z: 0,
  nearby: [],
  makesRoom: 0,
  inside: null,
  own: 0,
});

/**
 * Everything with wheels. Each one keeps the piece of road that it has in front, nobody goes where there is somebody, and
 * who cannot go on leaves room for the rest. Ways cross and share roads, and before this one of each four times that
 * somebody looked at a crossing there was a car inside another one.
 */
export function createRoadTraffic(roads: Roads): RoadTraffic {
  const { streets, line, delivery, cargo } = layStreets(roads);
  const drivers = roads.cars.flatMap(({ many, speed }, street) =>
    Array.from({ length: many }, (_, index) =>
      driverOf(
        'car',
        streets[street] ?? line,
        speed * (0.9 + ((index * 13 + street * 5) % 10) * 0.02),
        // Spread over their street, but not as soldiers
        (index + ((index * 7 + street * 3) % 5) * 0.12) / many,
      ),
    ),
  );
  const coach = driverOf('bus', line, 0, 0);
  const service = createBus(line.way.length, roads.bus.stops);
  coach.metres = service.metres;
  const all: readonly Driver[] = [
    ...drivers,
    coach,
    driverOf('van', delivery, 2.3, 0.17),
    ...[0.1, 0.62].map((from) => driverOf('truck', cargo, 2, from)),
  ];
  /** The big ones go first: they need more room, and there are few. */
  const order = [...all].toReversed();

  // Nobody begins on top of anybody, nor face to face
  for (const [index, one] of order.entries()) {
    if (one === coach) continue;
    const before = order.slice(0, index);
    const { long } = bodies[one.kind];
    const isWrong = () => {
      if (isPressedAt(one, one.metres)) return true;
      for (let far = -long; far <= long; far += step)
        if (before.some((other) => isTaken(one, one.metres + far, other, gap))) return true;
      return false;
    };
    while (isWrong()) one.metres += 0.5;
  }

  function look(people: readonly Pick<Point3, 'x' | 'z'>[]): void {
    meet(all);
    // Who is inside of a roundabout goes first
    for (const one of order) if (one.inside) lookAhead(one, all, people);
    for (const one of order) if (!one.inside) lookAhead(one, all, people);
    for (const one of all) one.makesRoom = roomFor(one);
  }

  /** It lets somebody pass, if there is nobody behind. */
  function goBack(one: Driver, elapsed: number): void {
    const metres = Math.min(one.back, goesBack.speed * elapsed);
    const tail = one.metres - bodies[one.kind].long - metres - gap;
    const isFree = one.nearby.every((other) => !isTaken(one, tail, other, 0));
    one.back = isFree ? one.back - metres : 0;
    if (isFree) one.metres = (one.metres - metres + one.way.length) % one.way.length;
  }

  let since = looksEvery;
  return {
    vehicles: all,
    ride(elapsed, people = []) {
      since += elapsed;
      if (since >= looksEvery) {
        since = 0;
        look(people);
      }
      for (const one of all) {
        one.aside += (one.makesRoom - one.aside) * (1 - Math.exp(-elapsed * movesOver));
        const most = Math.sqrt(2 * brakes * Math.max(0, one.free - gap));
        const room = Math.max(0, one.free - gap / 2);
        if (one === coach) {
          const before = one.metres;
          one.now = service.ride(elapsed, { speed: most, metres: room });
          one.metres = service.metres;
          one.free -= Math.max(0, one.metres - before);
          continue;
        }
        if (one.back > 0) {
          goBack(one, elapsed);
          continue;
        }
        const wanted = Math.min(one.speed, most);
        // It brakes as fast as it has to, and nobody leaves as a rocket
        one.now += (wanted - one.now) * (1 - Math.exp(-elapsed * (wanted < one.now ? 12 : 2.6)));
        const goes = Math.min(one.now * elapsed, room);
        one.metres = (one.metres + goes) % one.way.length;
        one.free -= goes;
        one.still = goes > 0 ? 0 : one.still + elapsed;
        if (one.still < patience) continue;
        one.still = 0;
        if (!isPressedAt(one, one.metres + bodies[one.kind].long + pressed))
          one.back = goesBack.metres;
      }
    },
  };
}
