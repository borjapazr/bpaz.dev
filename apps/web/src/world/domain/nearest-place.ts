import { type PlaceId, placeIds } from '@bpaz/contracts';
import { type NetworkId, networksOnMap, placesOnMap } from '@bpaz/map-data';

/** A round piece of the map. */
export interface Round {
  readonly x: number;
  readonly z: number;
  readonly reach: number;
  /** Other rounds that are part of the same thing. */
  readonly also?: readonly Round[];
}

/** The one that belongs to a place. */
export interface Spot extends Round {
  readonly place: PlaceId;
}

/** A stone with the sign of a network: it does not open a card, but the network. */
export interface Door extends Round {
  readonly network: NetworkId;
}

export function mainSpot(place: PlaceId): Spot {
  const { at, reach, also = [] } = placesOnMap[place];
  return {
    place,
    x: at[0],
    z: at[1],
    reach,
    also: also.map(([x, z, size]) => ({ x, z, reach: size })),
  };
}

const doors: readonly NetworkId[] = ['github', 'linkedin', 'x'];
/** What each place is about. There is one of each, always the same: a place never introduces itself twice. */
const spots: readonly (Spot | Door)[] = [
  ...placeIds.map(mainSpot),
  ...doors.map((network) => Object.assign({ network }, networksOnMap[network])),
];
/** And what else is part of it: pressing the barn opens the farm. */
const rounds = spots.flatMap((spot) =>
  [spot, ...(spot.also ?? [])].map((round) => ({ spot, round })),
);

/**
 * Which place somebody means when they press a point of the map. Small places inside big ones win:
 * pressing the hórreo opens the hórreo, not Frades.
 */
export function spotAt(x: number, z: number): Spot | Door | null {
  let best: (typeof rounds)[number] | null = null;
  for (const one of rounds) {
    const { round } = one;
    if (Math.hypot(round.x - x, round.z - z) > round.reach) continue;
    if (best === null || round.reach < best.round.reach) best = one;
  }
  return best?.spot ?? null;
}

export function nearestPlace(x: number, z: number): PlaceId | null {
  const spot = spotAt(x, z);
  return spot && 'place' in spot ? spot.place : null;
}

/** How many times farther than its edge somebody has to be to see the line whole. */
const farEnough = 2.4;

/**
 * Whether the line that goes round something looks like it from a point that is so many metres from its middle. Who is
 * already at the door has it behind too, and what is left of it is a stroke that crosses what they are looking at.
 */
export function isSeenAround({ reach }: Round, away: number): boolean {
  return away > reach * farEnough;
}

/** So many points, all as far apart, round everything that a thing has: one line, whatever it is made of. */
export function outlineOf(spot: Round, points: number): readonly { x: number; z: number }[] {
  const all = [spot, ...(spot.also ?? [])].flatMap(({ x, z, reach }) =>
    Array.from({ length: 48 }, (_, step) => {
      const angle = (step / 48) * Math.PI * 2;
      return { x: x + Math.cos(angle) * reach, z: z + Math.sin(angle) * reach };
    }),
  );
  const around = hullOf(all);
  const lengths = around.map((from, index) => {
    const to = around[(index + 1) % around.length] ?? from;
    return Math.hypot(to.x - from.x, to.z - from.z);
  });
  const whole = lengths.reduce((sum, length) => sum + length, 0);
  let [side, before] = [0, 0];
  return Array.from({ length: points }, (_, index) => {
    const goal = (index / points) * whole;
    while (side < lengths.length - 1 && before + (lengths[side] ?? 0) < goal) {
      before += lengths[side] ?? 0;
      side += 1;
    }
    const from = around[side] ?? spot;
    const to = around[(side + 1) % around.length] ?? from;
    const part = (goal - before) / Math.max(0.0001, lengths[side] ?? 1);
    return { x: from.x + (to.x - from.x) * part, z: from.z + (to.z - from.z) * part };
  });
}

interface Dot {
  readonly x: number;
  readonly z: number;
}

/** One side of the band: only the points where it turns to the same hand. */
function halfOf(points: readonly Dot[]): Dot[] {
  const kept: Dot[] = [];
  for (const point of points) {
    for (;;) {
      const [one, two] = [kept.at(-2), kept.at(-1)];
      if (!one || !two) break;
      if ((two.x - one.x) * (point.z - one.z) - (two.z - one.z) * (point.x - one.x) > 0) break;
      kept.pop();
    }
    kept.push(point);
  }
  return kept.slice(0, -1);
}

/** As a rubber band round them. */
function hullOf(points: readonly Dot[]): Dot[] {
  const sorted = points.toSorted((one, other) => one.x - other.x || one.z - other.z);
  return [...halfOf(sorted), ...halfOf(sorted.toReversed())];
}
