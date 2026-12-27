import type { Point3 } from '../camera.ts';
import { add, rotate, turnAround } from '../vector.ts';

/**
 * How a dog of four legs is put together, as `art/pieces/copita.py` models her: standing, looking to the
 * south, in metres. Each leg turns at the hip and at the knee.
 */
const joints = {
  front: { hip: { y: 0.34, z: 0.195 }, knee: { y: 0.215, z: 0.165 }, paw: { y: 0.02, z: 0.2 } },
  back: { hip: { y: 0.35, z: -0.2 }, knee: { y: 0.225, z: -0.15 }, paw: { y: 0.02, z: -0.219 } },
} as const;
const aside = { front: 0.07, back: 0.072 } as const;
export const neck = { y: 0.57, z: 0.3 } as const;
export const tailRoot = { y: 0.465, z: -0.29 } as const;
export const earRoot = { x: 0.055, y: 0.722, z: 0.352 } as const;

type End = keyof typeof joints;
export interface Leg {
  readonly end: End;
  readonly side: 'left' | 'right';
  /** When it lands, in parts of a stride: a gallop, the front ones and then the back ones. */
  readonly ahead: number;
}
export const legs: readonly Leg[] = [
  { end: 'front', side: 'left', ahead: 0 },
  { end: 'front', side: 'right', ahead: 0.1 },
  { end: 'back', side: 'left', ahead: 0.52 },
  { end: 'back', side: 'right', ahead: 0.62 },
];

/** Where a joint is, with the side that it is on. */
export const jointOf = (
  { end, side }: Leg,
  joint: 'hip' | 'knee',
): readonly [number, number, number] => {
  const { y, z } = joints[end][joint];
  return [side === 'left' ? aside[end] : -aside[end], y, z];
};

/** Radians, and with a plus what goes backwards. */
export interface Bend {
  readonly hip: number;
  readonly knee: number;
}

/** What each leg does at a moment of a stride: it pushes straight, and comes back folded. */
export function strideOf({ end, ahead }: Leg, step: number, effort: number): Bend {
  const phase = step + ahead * Math.PI * 2;
  const folds = Math.max(0, -Math.cos(phase)) * (end === 'front' ? 1.15 : 0.85);
  return { hip: Math.sin(phase) * 0.72 * effort, knee: folds * effort };
}

/** Sitting: how much her back goes up, and how the legs of each end are. */
export const sitting = {
  back: -0.5,
  front: { hip: 0.5, knee: 0 },
  // The thighs forward and the shins under them
  hind: { hip: -0.92, knee: 1.76 },
} as const;

/** Her back turns round her shoulders, so the front paws stay where they are. */
export function shoulderedBy(angle: number): { readonly y: number; readonly z: number } {
  const { y, z } = joints.front.hip;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  return { y: y - (y * cos - z * sin), z: z - (y * sin + z * cos) };
}

const across: Point3 = { x: 1, y: 0, z: 0 };
const bend = (point: Point3, joint: { y: number; z: number }, angle: number): Point3 => {
  const from = { x: 0, y: joint.y, z: joint.z };
  return add(from, rotate(turnAround(across, angle), add(point, from, -1)));
};

/** Where the paw of a leg is, with her back at an angle. For the tests: it has to be on the ground. */
export function pawOf({ end }: Leg, { hip, knee }: Bend, back = 0): Point3 {
  const own = joints[end];
  const shin = bend({ x: 0, ...own.paw }, own.knee, knee);
  const leg = bend(shin, own.hip, hip);
  return add(rotate(turnAround(across, back), leg), { x: 0, ...shoulderedBy(back) });
}
