import type { Point3 } from '../camera.ts';
import type { Pose } from './pose.ts';

type Flat = Pick<Point3, 'x' | 'z'>;

/** Where each one picks: near which vine, and with what on. The rest comes from the vines that are there. */
export const pickers: readonly (Flat & { readonly shirt: string; readonly vines: number })[] = [
  { x: 63.6, z: 29.6, shirt: '#e3b52f', vines: 5 },
  { x: 68.6, z: 29.5, shirt: '#8c2f45', vines: 6 },
  { x: 71.6, z: 30.6, shirt: '#3f6fb0', vines: 5 },
  { x: 63.4, z: 31.6, shirt: '#4d8a57', vines: 5 },
];
/** How tall they are, and how far from a vine one stands to pick from it. */
export const harvesterTall = 0.98;
export const armsLength = 0.42;

/** The vines of the same row as one, side by side and in order: `count` of them, round the nearest one. */
export function rowNear(
  vines: readonly Point3[],
  { x, z }: Flat,
  count: number,
): readonly Point3[] {
  const [nearest] = vines.toSorted(
    (a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z),
  );
  if (!nearest) return [];
  // A row bends with the hill, but not much from one vine to the next
  const row = vines
    .filter((one) => {
      const aside = Math.abs(one.x - nearest.x);
      return aside < 4 && Math.abs(one.z - nearest.z) < 0.12 + aside * 0.16;
    })
    .toSorted((a, b) => a.x - b.x);
  const middle = row.indexOf(nearest);
  const from = Math.max(0, Math.min(row.length - count, middle - Math.floor(count / 2)));
  return row.slice(from, from + count);
}

/** Seconds at each vine, and seconds to go to the next one. */
const cuts = 5.4;
const walks = 1.5;
const each = cuts + walks;
/** From the vine to the basket and back. */
const beat = 1.35;

const soft = (value: number) => {
  const amount = Math.min(1, Math.max(0, value));
  return amount * amount * (3 - 2 * amount);
};
const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;

export interface Picking {
  /** Which vine, from the first of the row. Between two whole numbers, on the way. */
  readonly vine: number;
  /** From 0, cutting, to 1, on their way. Then they look ahead. */
  readonly walking: number;
  /** Which way they go: 1 to the east. */
  readonly way: 1 | -1;
  /** From 0, the hand on the vine, to 1, in the basket. */
  readonly drops: number;
}

/** There and back along a row of so many vines. */
export function pickingAt(seconds: number, vines: number): Picking {
  const legs = Math.max(1, vines - 1);
  const time = seconds / each;
  const leg = Math.floor(time);
  const isBack = Math.floor(leg / legs) % 2 === 1;
  const done = leg % legs;
  const inside = (time - leg) * each;
  const along = soft((inside - cuts) / walks);
  const place = done + along;
  return {
    vine: isBack ? legs - place : place,
    walking: Math.sin(along * Math.PI),
    way: isBack ? -1 : 1,
    drops: (1 - Math.cos((inside / beat) * Math.PI * 2)) / 2,
  };
}

/** Cutting: one hand has the basket, and the other goes from the vine to it. */
export function pickingPose({ walking, drops }: Picking): Pose {
  const still = 1 - walking;
  return {
    left: [0.3, 0.3 * still, 0.35 + 0.5 * still, 0.1],
    right: [
      mix(0.12, 0.05, drops),
      mix(0.1, mix(1.45, 0.55, drops), still),
      mix(0.4, mix(0.25, 0.95, drops), still),
      mix(0.05, mix(0.1, 0.75, drops), still),
    ],
    crouch: 0.18 * still + 0.12 * drops * still,
    lean: 0.05 + 0.16 * still + 0.08 * drops * still,
    yaw: 0,
    pitch: -0.12 * still - 0.22 * drops * still,
  };
}

/** The stairs of the terraces, from the second one down to the jetty, step by step. */
export const stairs: readonly (readonly [x: number, y: number, z: number])[] = [
  [67.2, 8.2, 28.95],
  [66.4, 7.92, 29.25],
  [66.05, 7.51, 29.8],
  [66.05, 7.13, 30.2],
  [66.05, 6.82, 30.6],
  [66.05, 6.73, 31],
  [66.05, 6.21, 31.5],
  [66.05, 6.12, 32.2],
  [66.05, 5.91, 32.65],
  [66.05, 5.8, 33],
  [66.05, 5.28, 33.4],
  [66, 5.1, 34],
  [65.8, 5.09, 34.4],
];
/** Where the boxes wait for the boat, on the wood of the jetty. */
export const jetty: Point3 = { x: 66.25, y: 5.09, z: 34.27 };
const down = 11;
const leaves = 1.4;
const up = 9;
const loads = 2.2;
export const porterTakes = down + leaves + up + loads;
/** How many boxes fit on the jetty until the boat takes them. */
export const boxesOnJetty = 6;

export interface Porter {
  /** From 0, on the terrace, to 1, on the jetty. */
  readonly along: number;
  readonly isLoaded: boolean;
  /** From 0 to 1, how much they bend to leave a box or to take one. */
  readonly bends: number;
  readonly isDown: boolean;
  /** How many have been left there. */
  readonly boxes: number;
}

/** Somebody has to take them to the river: no machine fits here. */
export function porterAt(seconds: number): Porter {
  const trip = Math.floor(seconds / porterTakes);
  const time = seconds - trip * porterTakes;
  const boxes = trip % (boxesOnJetty + 1);
  if (time < down) return { along: time / down, isLoaded: true, bends: 0, isDown: true, boxes };
  const after = (trip + 1) % (boxesOnJetty + 1);
  if (time < down + leaves) {
    const part = (time - down) / leaves;
    const isLoaded = part < 0.5;
    return {
      along: 1,
      isLoaded,
      bends: Math.sin(part * Math.PI),
      isDown: true,
      boxes: isLoaded ? boxes : after,
    };
  }
  const climbing = time - down - leaves;
  if (climbing < up) {
    return { along: 1 - climbing / up, isLoaded: false, bends: 0, isDown: false, boxes: after };
  }
  const part = (climbing - up) / loads;
  return {
    along: 0,
    isLoaded: part > 0.5,
    bends: Math.sin(part * Math.PI),
    isDown: false,
    boxes: after,
  };
}
