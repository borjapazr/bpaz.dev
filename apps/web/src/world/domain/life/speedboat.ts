import { smoothstep } from '../entrance/timeline.ts';
import { type Haste, sailed } from './fleet.ts';
import { type OnTheWater, waterBetween, type WhoIsIn } from './sea-creatures.ts';
import { smoothRoute } from './smooth-route.ts';

/**
 * The fastest boat of the ría. It carries an empanada, and there is only one way that it does not get
 * cold: between the cape and the islands, round the lighthouse and through the buoys.
 */
const way = smoothRoute(
  (
    [
      [-29.5, 41.3],
      [-30.3, 38.4],
      [-34.6, 35.6],
      [-41, 31.5],
      [-45.6, 24.4],
      [-49.5, 19.6],
      [-56, 19.4],
      [-63, 17],
      [-66.4, 10],
      [-64.5, 2],
      [-59.5, -5],
      [-57.4, -12],
      [-58.4, -19],
      [-57.2, -26],
      [-58.6, -34],
      [-64, -41],
      [-70.5, -38],
      [-72.5, -28],
      [-70, -12],
      [-71.5, 6],
      [-67, 23],
      [-58, 37.5],
      [-49.5, 50],
      [-46.5, 60],
      [-44, 68.5],
      [-37.5, 70.5],
      [-32.2, 64.5],
      [-30.4, 56.5],
      [-29, 50.5],
      [-28.8, 45.5],
      [-29.5, 41.3],
    ] as const
  ).map(([x, z]) => [x, 0, z] as const),
  false,
);
export const raceLength = way.length;

/** Where it waits, with its engines quiet. */
export const mooring = { ...way.at(0), y: 0 } as const;

/** Seconds that it takes to warm its engines up, to be at full speed and to stop. */
const pace = { warms: 1.3, starts: 2.8, stops: 3.6 } as const;

/** Waves that are too high to go through them: at how many seconds it flies, and how high. */
const leaps = [
  { at: 5.6, lasts: 0.75, high: 0.75 },
  { at: 9.4, lasts: 0.6, high: 0.5 },
  { at: 12.7, lasts: 0.95, high: 1.15 },
  { at: 16.1, lasts: 0.7, high: 0.65 },
] as const;

export interface Racing extends OnTheWater {
  readonly y: number;
  readonly turn: number;
  /** Its bow up, and its weight to the side where it turns. */
  readonly pitch: number;
  readonly roll: number;
  readonly throttle: number;
  /** From 0, in the air, to 1: how much of it touches the water. */
  readonly wet: number;
}

const shortest = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));
const between = (value: number, most: number) => Math.min(most, Math.max(0, value));

export interface Race {
  /** From the first noise of its engines to the last one. */
  readonly takes: number;
  metresAt(seconds: number): number;
  at(seconds: number): Racing;
}

/** The whole way, at so many metres per second. */
export function createRace(fastest: number): Race {
  const { warms, starts, stops } = pace;
  /** Seconds at full speed: what is left of the way after starting and stopping. */
  const cruise = way.length / fastest - starts / 2 - stops / 2;
  const full = warms + starts;
  const brakes = full + cruise;
  const takes = brakes + stops;

  const throttleAt = (seconds: number) =>
    Math.min(between((seconds - warms) / starts, 1), between((takes - seconds) / stops, 1));

  function metresAt(seconds: number): number {
    const up = between(seconds - warms, starts);
    const down = between(seconds - brakes, stops);
    return (
      fastest *
      (up ** 2 / starts / 2 + between(seconds - full, cruise) + down - down ** 2 / stops / 2)
    );
  }

  return {
    takes,
    metresAt,
    at(seconds) {
      const throttle = throttleAt(seconds);
      const metres = metresAt(seconds);
      const { x, z, turn } = way.at(metres);
      const ahead = way.at(Math.min(way.length, metres + 2.4)).turn;
      const behind = way.at(Math.max(0, metres - 2.4)).turn;
      const bend = shortest(ahead - behind);
      const leap = leaps.find(({ at, lasts }) => seconds >= at && seconds < at + lasts);
      const part = leap ? (seconds - leap.at) / leap.lasts : 0;
      const flight = leap ? leap.high * 4 * part * (1 - part) : 0;
      // Small waves all the time: at this pace, water is as hard as a road with holes
      const chop = leap
        ? 0
        : (Math.abs(Math.sin(seconds * 7.3)) * 0.1 + Math.abs(Math.sin(seconds * 11.9)) * 0.05) *
          throttle;
      const climbs =
        smoothstep(warms, warms + 0.7, seconds) *
        (1 - smoothstep(warms + 1.2, full + 0.6, seconds));
      const leans = Math.max(-0.5, Math.min(0.5, bend * 0.75));
      return {
        x,
        z,
        // It climbs from its stern, and not from its middle
        y: -0.14 + throttle * 0.21 + climbs * 0.3 + chop + flight,
        turn,
        pitch:
          climbs * 0.34 +
          throttle * 0.085 +
          Math.sin(seconds * 7.3) * 0.035 * throttle +
          // The wave lifts it, and does not throw it: from one drawing to the next its bow was somewhere else
          0.26 *
            Math.cos(part * Math.PI) *
            smoothstep(0, 0.2, part) *
            (1 - smoothstep(0.8, 1, part)),
        roll: (Math.sin(seconds * 5.1) * 0.025 - leans) * throttle,
        throttle,
        wet: 1 - smoothstep(0.02, 0.24, flight),
      };
    },
  };
}

/** Whether it comes back to the water between two moments, and how hard. */
export function landsBetween(before: number, now: number): number {
  const leap = leaps.find(({ at, lasts }) => before < at + lasts && now >= at + lasts);
  return leap ? leap.high : 0;
}

/** As fast as it can, or as it has to. */
const usual = createRace(16);
const races = [16, 17.2, 14.8, 18.4, 13.6, 19.6, 12.4, 20.8, 11.4].map(createRace);

const asAlways: Haste = { pace: 1, lasts: 0 };
/** What the skippers do when they hear it coming: first what is noticed the least. */
const hastes: readonly Haste[] = [
  asAlways,
  { pace: 1.6, lasts: 4 },
  { pace: 0.5, lasts: 4 },
  { pace: 1.6, lasts: 12 },
  { pace: 0.5, lasts: 12 },
  { pace: 2, lasts: 6 },
  { pace: 0.25, lasts: 14 },
];

/** How often it looks, in seconds. */
const looks = 0.15;

/**
 * It leaves when it is pressed, and it meets nobody: it goes faster or slower, and if that is not enough the fleet makes
 * room. `fleetIn` says where the boats of the ría will be, and `othersIn`, who does not listen to anybody.
 */
export function leavesAmong(
  fleetIn: WhoIsIn,
  othersIn: WhoIsIn = () => [],
): { readonly race: Race; readonly haste: Haste } {
  let best = { race: usual, haste: asAlways, water: -Infinity };
  for (const haste of hastes) {
    // Each race looks at them again, and they are in the same place
    const seen: (readonly OnTheWater[])[] = [];
    for (const race of races) {
      let water = Infinity;
      // Less than what there is already is not going to be chosen
      for (let look = Math.ceil(pace.warms / looks); look * looks < race.takes; look++) {
        const seconds = look * looks;
        const here = way.at(race.metresAt(seconds));
        const others = (seen[look] ??= [...fleetIn(sailed(haste, seconds)), ...othersIn(seconds)]);
        for (const other of others) water = Math.min(water, waterBetween(here, other));
        if (water <= best.water) break;
      }
      if (water > best.water) best = { race, haste, water };
      if (best.water >= 0) return best;
    }
  }
  return best;
}

/** Where it will be for the others, so many seconds after it left. Nobody, when it is back. */
export const racing =
  (race: Race, since: number): WhoIsIn =>
  (seconds) =>
    since + seconds > race.takes ? [] : [race.at(since + seconds)];
