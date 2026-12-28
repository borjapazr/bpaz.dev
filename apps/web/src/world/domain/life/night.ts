import type { SecretId } from '@bpaz/contracts';

import type { Point3 } from '../camera.ts';
import { smoothstep } from '../entrance/timeline.ts';
import { add, mix } from '../vector.ts';
import { createRoute } from './route.ts';

/** What only happens at night, and not every night. */
export type NightGuestId = Extract<SecretId, 'saucer' | 'moon' | 'lights'>;

/** Where the cow sleeps, in the meadow of Frades, with room around it. */
export const meadow = { x: 64.3, y: 4.58, z: 0.9 } as const;

/** Seconds of each part of the visit. It takes the cow, and a while later it brings it back. */
const visit = { comes: 4, lights: 1, lifts: 5, leaves: 3.5, away: 6 } as const;
const half = visit.comes + visit.lights + visit.lifts + visit.leaves;
const hover: Point3 = { x: 0, y: 8, z: 0 };
const fromWhere: Point3 = { x: 34, y: 34, z: -26 };
const toWhere: Point3 = { x: -42, y: 40, z: -20 };
/** Inside the saucer. */
const inside = 7;

export interface SaucerPose {
  /** From the meadow. */
  readonly at: Point3;
  /** From 0 to 1. */
  readonly beam: number;
  /** How high the cow is. Null when it is somewhere else. */
  readonly cow: number | null;
}

const slowDown = (amount: number) => 1 - (1 - amount) ** 3;
const speedUp = (amount: number) => amount ** 3;

export function saucerAt(seconds: number): SaucerPose | null {
  if (seconds < 0 || seconds > half * 2 + visit.away) return null;
  const isBack = seconds > half;
  if (isBack && seconds < half + visit.away) return { at: toWhere, beam: 0, cow: null };
  const since = isBack ? seconds - half - visit.away : seconds;
  const lit = visit.comes + visit.lights;
  const up = lit + visit.lifts;
  if (since < visit.comes) {
    const at = mix(isBack ? toWhere : fromWhere, hover, slowDown(since / visit.comes));
    return { at, beam: 0, cow: isBack ? null : 0 };
  }
  const beam = smoothstep(visit.comes, lit, since) * (1 - smoothstep(up - 0.3, up + 0.3, since));
  if (since < up) {
    const amount = smoothstep(lit, up, since);
    return { at: hover, beam, cow: inside * (isBack ? 1 - amount : amount) };
  }
  const at = mix(hover, isBack ? fromWhere : toWhere, speedUp((since - up) / visit.leaves));
  return { at, beam, cow: isBack ? 0 : null };
}

/** What is heard of it, there and back: how it brakes, and the light that takes the cow or leaves it. */
export const saucerSounds = [0, half + visit.away].flatMap((from) => [
  { at: from + 0.3, what: 'saucer' as const },
  { at: from + visit.comes + visit.lights - 0.6, what: 'beam' as const },
]);

const crossing = 9;

/** A bike across the moon, in radii of its disc: with a basket, and with somebody in it. */
export function riderAt(
  seconds: number,
): { readonly across: number; readonly up: number; readonly lean: number } | null {
  const amount = seconds / crossing;
  if (amount < 0 || amount > 1) return null;
  return {
    across: -3.4 + amount * 6.8,
    up: -0.75 + Math.sin(amount * Math.PI) * 0.75,
    lean: 0.32 - amount * 0.5,
  };
}

/** The footbridge from the shore to the lighthouse. In centimetres. */
// prettier-ignore
const footbridge = createRoute([
  -3674, 167, 196, -3831, 170, 231, -3987, 170, 266, -4140, 169, 315, -4286, 165, 382,
  -4429, 165, 454, -4573, 165, 526, -4717, 165, 596, -4861, 165, 667, -4933, 171, 702,
  -5006, 288, 736, -5082, 305, 762, -5156, 325, 793, -5212, 340, 849, -5229, 355, 927,
  -5235, 372, 1007, -5261, 384, 1082, -5322, 388, 1134, -5394, 400, 1169, -5473, 405, 1179,
  -5547, 409, 1149, -5613, 408, 1104, -5680, 409, 1060,
], false);
export const lights = { count: 7, speed: 0.62, apart: 1.15 } as const;

export interface LightPose extends Point3 {
  readonly turn: number;
  /** They light up when they come and go out before leaving. */
  readonly shine: number;
}

/** Seven lights that cross on their own, one after another. */
export function lightsAt(seconds: number): readonly (LightPose | null)[] {
  return Array.from({ length: lights.count }, (_, index) => {
    const metres = seconds * lights.speed - index * lights.apart;
    if (metres < 0 || metres > footbridge.length) return null;
    const { x, y, z, turn } = footbridge.at(metres);
    const shine =
      smoothstep(0, 2, metres) *
      (1 - smoothstep(footbridge.length - 2.5, footbridge.length - 0.3, metres));
    return { x, y, z, turn, shine };
  });
}

export const nightTakes: Readonly<Record<NightGuestId, number>> = {
  saucer: half * 2 + visit.away,
  moon: crossing,
  lights: (footbridge.length + lights.count * lights.apart) / lights.speed,
};

/** Where to look at to see each one. The moon is wherever the sky says. */
export const nightPlaces: Readonly<Record<Exclude<NightGuestId, 'moon'>, Point3>> = {
  saucer: add(meadow, { x: 0, y: 4, z: 0 }),
  lights: { x: -46.5, y: 2.5, z: 5.6 },
};

/** The goblin of the houses of Galicia: corners of Frades where he waits, with his red hat. */
export const hidingPlaces = [
  [64.6, -9.5],
  [59.6, -9.1],
  [42.3, -1.2],
  [48, -9],
  [43.1, -15.7],
  [53.2, -6.1],
  [41.3, -21.5],
  [68.9, -14.9],
] as const;

export interface NightSky {
  readonly night: number;
  readonly cloud: number;
  readonly rain: number;
}

/** Who can come with this sky: nobody by day, and only the seven lights when it is overcast. */
export function whoMayCome({ night, cloud, rain }: NightSky): readonly NightGuestId[] {
  if (night < 0.75 || rain > 0.3) return [];
  return cloud < 0.55 ? ['saucer', 'moon', 'lights'] : ['lights'];
}
