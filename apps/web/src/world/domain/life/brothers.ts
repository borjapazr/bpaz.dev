import type { Point3 } from '../camera.ts';
import { court } from './game.ts';
import { smoothRoute } from './smooth-route.ts';

/**
 * What the two brothers are up to. `game` and `duel` are for both; in the others Borja is in his
 * square, and Mauro behind him, by the stable with a hose, or nobody knows where.
 */
export const plans = ['game', 'horns', 'hose', 'duel', 'away'] as const;
export type Plan = (typeof plans)[number];

/** The plans for which Borja leaves his square. */
export const isForBoth = (plan: Plan): boolean => plan === 'game' || plan === 'duel';

export interface Outside {
  readonly night: number;
  readonly rain: number;
}

/** Whether somebody would be doing this at this hour and with this weather. */
export function isTimeFor(plan: Plan, { night, rain }: Outside): boolean {
  if (plan === 'away') return true;
  if (rain > 0.3) return false;
  return plan === 'duel' ? night > 0.75 : night < 0.6;
}

/** How often each one happens, of a hundred times. He is not always there. */
const byDay: readonly (readonly [Plan, number])[] = [
  ['game', 40],
  ['horns', 22],
  ['hose', 20],
  ['away', 18],
];
const byNight: readonly (readonly [Plan, number])[] = [
  ['duel', 60],
  ['away', 40],
];

/** What they do now, by chance: from 0 to 1. Who has come to see Borja finds him at home. */
export function planFor(outside: Outside, chance: number, isBorjaHome = false): Plan {
  const all = (outside.night > 0.75 ? byNight : byDay).filter(
    ([plan]) => isTimeFor(plan, outside) && !(isBorjaHome && isForBoth(plan)),
  );
  const whole = all.reduce((sum, [, often]) => sum + often, 0);
  let left = chance * whole;
  for (const [plan, often] of all) {
    left -= often;
    if (left < 0) return plan;
  }
  return 'away';
}

/** Where the hose is, and where he stands with it. */
export const hosePlace = { x: 50.35, y: 4.66, z: -9.95 } as const;
/** The other end of the hose, where `art/lib/frades/farm.py` left it. */
export const hoseEnd = { x: 51.35, y: 4.68, z: -10.35 } as const;
/** Where Borja stands, in his square, and which way he looks. */
export const borjaPlace = { x: 36.6, y: 4.61, z: 0.1, turn: -0.3 } as const;

/** Where one has to look to see each thing. */
export const placeOf: Readonly<Record<Plan, Point3 | null>> = {
  game: { x: court.x, y: court.y + 0.7, z: court.z + 2.3 },
  duel: { x: court.x, y: court.y + 0.7, z: court.z + 2.3 },
  horns: { ...borjaPlace, y: borjaPlace.y + 0.7 },
  hose: { ...hosePlace, y: hosePlace.y + 0.7 },
  away: null,
};

/** From the court to the square, across the road: when somebody comes to see him, he runs. */
export const wayHome = smoothRoute(
  [
    [37.6, borjaPlace.y, -11.1],
    [37.5, borjaPlace.y, -9.6],
    [37.2, borjaPlace.y, -7.6],
    [36.9, borjaPlace.y, -5.6],
    [35.75, borjaPlace.y, -3.6],
    [35.6, borjaPlace.y, -1.6],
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
