import type { Point3 } from '../camera.ts';
import { smoothstep } from '../entrance/timeline.ts';

export type Coat = 'blonde' | 'patched';

/** The one of Frades, and the one by the river, below the castle of the roundabout. */
export const meadows = ['frades', 'river'] as const;

export interface Cow extends Point3 {
  readonly coat: Coat;
  readonly meadow: (typeof meadows)[number];
  /** Where it looks. 0 is to the south. */
  readonly turn: number;
}

export const herd: readonly Cow[] = [
  { coat: 'blonde', meadow: 'frades', x: 63.4, y: 4.58, z: -1.3, turn: 1.67 },
  { coat: 'patched', meadow: 'frades', x: 66, y: 4.56, z: -0.3, turn: 4.51 },
  { coat: 'patched', meadow: 'frades', x: 61.4, y: 4.56, z: -0.6, turn: 1.34 },
  { coat: 'blonde', meadow: 'frades', x: 66.6, y: 4.56, z: -2.6, turn: 5.3 },
  { coat: 'patched', meadow: 'frades', x: 63.9, y: 4.57, z: -3.3, turn: 3.28 },
  { coat: 'blonde', meadow: 'frades', x: 61.2, y: 4.56, z: 1.2, turn: 2.31 },
  { coat: 'patched', meadow: 'river', x: -12.1, y: 3.44, z: 5.5, turn: 4.32 },
  { coat: 'blonde', meadow: 'river', x: -11.3, y: 3.74, z: 4.1, turn: 1.97 },
  { coat: 'patched', meadow: 'river', x: -10.9, y: 3.79, z: 6.6, turn: 5.21 },
];

/** Where three of them go when they feel like crossing the road, and towards where they look there. */
const across: Readonly<Record<number, Pick<Cow, 'x' | 'z' | 'turn'>>> = {
  6: { x: -14.05, z: 6.1, turn: 5.2 },
  7: { x: -12.75, z: 3.75, turn: 4.5 },
  8: { x: -13.45, z: 4.9, turn: 4.9 },
};

/** A cow on its way to the road: from 0, in its meadow, to 1, in the middle. */
export function cowOnItsWay(cow: Cow, index: number, amount: number): Cow {
  const goal = across[index];
  if (!goal || amount <= 0) return cow;
  const turned = Math.atan2(Math.sin(goal.turn - cow.turn), Math.cos(goal.turn - cow.turn));
  return {
    ...cow,
    x: cow.x + (goal.x - cow.x) * amount,
    z: cow.z + (goal.z - cow.z) * amount,
    turn: cow.turn + turned * amount,
  };
}

/** What they take of the road, for who comes in a car: the head and the back of each one that is crossing. */
export function cowsInTheWay(amount: number): readonly Point3[] {
  if (amount <= 0) return [];
  return herd.flatMap((cow, index) => {
    if (!across[index]) return [];
    const { x, y, z, turn } = cowOnItsWay(cow, index, amount);
    return [0.4, -0.3].map((along) => ({
      x: x + Math.sin(turn) * along,
      y,
      z: z + Math.cos(turn) * along,
    }));
  });
}

export interface CowPose {
  /** How low its head is: from 0, up, to 1, on the grass. */
  readonly low: number;
  /** How much it cares about whoever is there. */
  readonly attention: number;
  /** Its jaw, or its nose among the grass. */
  readonly nod: number;
  readonly tail: number;
}

/** Seconds of a meal, with its look around at the end. Each cow has its own. */
const meal = (index: number) => 19 + ((index * 7) % 5) * 3.1;

/** What a cow is doing: it eats, and now and then it lifts its head and chews while it looks. */
export function cowAt(seconds: number, index: number): CowPose {
  const lasts = meal(index);
  const time = (seconds + index * 8.3) % lasts;
  const looksFrom = lasts * 0.66;
  const up =
    smoothstep(looksFrom, looksFrom + 1.8, time) * (1 - smoothstep(lasts - 1.9, lasts, time));
  const eating = Math.sin(seconds * 2.3 + index * 1.9) * 0.05;
  const chewing = Math.sin(seconds * 5.2 + index) * 0.025;
  // Flies come in turns: a couple of strokes, and then nothing
  const flies = Math.max(0, Math.sin(seconds * 0.55 + index * 2.1)) ** 3;
  return {
    low: 1 - up,
    attention: up,
    nod: eating * (1 - up) + chewing * up,
    tail: Math.sin(seconds * 4.4 + index) * (0.08 + 0.42 * flies),
  };
}

/** The most that a neck turns to a side. */
const mostNeck = 1;

/** How much a cow has to turn its head to look at somebody. What is behind it does not exist. */
export function neckTowards({ x, z, turn }: Cow, to: Pick<Point3, 'x' | 'z'>): number {
  const wanted = Math.atan2(to.x - x, to.z - z) - turn;
  const short = Math.atan2(Math.sin(wanted), Math.cos(wanted));
  return Math.min(mostNeck, Math.max(-mostNeck, short));
}
