import type { Point3 } from '../camera.ts';
import { meadow } from './game.ts';
import { puddle } from './puddles.ts';
import { smoothRoute } from './smooth-route.ts';

/**
 * What the two brothers are up to. `game`, `duel` and `stars` are for both; in the others Borja is in
 * his square, and Mauro behind him, by the stable with a hose, on the meadow with a kite, in a puddle or
 * nobody knows where.
 */
export const plans = ['game', 'duel', 'kite', 'horns', 'hose', 'puddles', 'stars', 'away'] as const;
export type Plan = (typeof plans)[number];

/** The plans for which Borja leaves his square. */
export const isForBoth = (plan: Plan): boolean =>
  plan === 'game' || plan === 'duel' || plan === 'stars';

export interface Outside {
  readonly night: number;
  readonly rain: number;
}

type Odds = readonly (readonly [Plan, number])[];
/** How often each one happens, of a hundred times. He is not always there. */
const byDay: Odds = [
  ['game', 30],
  ['duel', 12],
  ['kite', 18],
  ['horns', 16],
  ['hose', 12],
  ['away', 12],
];
const byNight: Odds = [
  ['duel', 42],
  ['stars', 34],
  ['away', 24],
];
const inTheRain: Odds = [
  ['puddles', 65],
  ['away', 35],
];
const nobodyOut: Odds = [['away', 100]];

/** What can be done at this hour and with this weather. */
function oddsFor({ night, rain }: Outside): Odds {
  if (rain > 0.3) return rain < 0.95 && night < 0.7 ? inTheRain : nobodyOut;
  return night > 0.7 ? byNight : byDay;
}

/** Whether somebody would be doing this at this hour and with this weather. */
export const isTimeFor = (plan: Plan, outside: Outside): boolean =>
  oddsFor(outside).some(([one]) => one === plan);

/** What they do now, by chance: from 0 to 1. Who has come to see Borja finds him at home. */
export function planFor(outside: Outside, chance: number, isBorjaHome = false): Plan {
  const all = oddsFor(outside).filter(([plan]) => !(isBorjaHome && isForBoth(plan)));
  const whole = all.reduce((sum, [, often]) => sum + often, 0);
  let left = chance * whole;
  for (const [plan, often] of all) {
    left -= often;
    if (left < 0) return plan;
  }
  return 'away';
}

/** Where the hose is, and where he stands with it. */
export const hosePlace = { x: 48.75, y: 4.65, z: -9.85 } as const;
/** The other end of the hose, where `art/lib/frades/farm.py` left it. */
export const hoseEnd = { x: 50.35, y: 4.67, z: -9.48 } as const;
/** Where Borja stands, in his square, and which way he looks. */
export const borjaPlace = { x: 36.6, y: 4.61, z: 0.1, turn: -0.3 } as const;

/** Where one has to look to see each thing. */
export const placeOf: Readonly<Record<Plan, Point3 | null>> = {
  game: { x: meadow.x, y: meadow.y + 0.7, z: meadow.z },
  duel: { x: meadow.x, y: meadow.y + 0.7, z: meadow.z },
  stars: { x: meadow.x, y: meadow.y + 0.3, z: meadow.z },
  kite: { x: meadow.x, y: meadow.y + 0.7, z: meadow.z + 1.3 },
  puddles: { ...puddle, y: puddle.y + 0.7 },
  horns: { ...borjaPlace, y: borjaPlace.y + 0.7 },
  hose: { ...hosePlace, y: hosePlace.y + 0.7 },
  away: null,
};

/** From the meadow to his place in the square: when somebody comes to see him, he runs. */
export const wayHome = smoothRoute(
  [
    [32.8, meadow.y, -5.7],
    [33.3, borjaPlace.y, -4.4],
    [34.5, borjaPlace.y, -3.3],
    [35.4, borjaPlace.y, -1.7],
    [borjaPlace.x, borjaPlace.y, borjaPlace.z],
  ],
  false,
);
/** Metres per second. And how far behind him his brother runs. */
export const runsHome = { speed: 4.6, behind: 1.3 } as const;

/** What Mauro does behind Borja: seconds of each part. */
const prank = { waits: 2.2, rises: 0.7, stays: 7.5, ducks: 0.5 } as const;
export const prankTakes = prank.waits + prank.rises + prank.stays + prank.ducks;

/** How much of Mauro is over his brother's shoulder: from 0, hidden, to 1, with his horns up. */
export function dareAt(seconds: number): number {
  const time = seconds % prankTakes;
  const up = (time - prank.waits) / prank.rises;
  const down = (time - prankTakes + prank.ducks) / prank.ducks;
  const amount = Math.min(1, Math.max(0, up)) * (1 - Math.min(1, Math.max(0, down)));
  return amount * amount * (3 - 2 * amount);
}
