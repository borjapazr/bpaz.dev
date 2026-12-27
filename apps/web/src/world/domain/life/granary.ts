import type { Point3 } from '../camera.ts';
import { smoothstep } from '../entrance/timeline.ts';

/**
 * An hórreo stands on legs, so it only needed a reason. It gets up, goes round its meadow, between the
 * wood and the road, and comes back to its place, as if nothing had happened.
 */
export const clearing = { x: 68.2, y: 6.01, z: -25.4 } as const;
/** How far from the middle it goes, to the east and to the south. */
const lap = { east: 1.6, south: 1.75 } as const;
/** Where it looks when it is at rest: to the south, towards who comes along the road. */
const home = { angle: Math.PI * 0.5 } as const;

/** Its hips, from the middle of its floor. */
export const hips: readonly (readonly [x: number, z: number])[] = [
  [-0.46, 0.8],
  [0.46, 0.8],
  [-0.46, -0.8],
  [0.46, -0.8],
];
const beats = { shakes: 1.4, rises: 4, walks: 22, sits: 25.4 } as const;
export const strollTakes = beats.sits;
/** How high its floor is: like any other, and on its legs. */
export const heights = { low: 0.62, high: 2.35 } as const;

/** One step of a leg, in seconds, and how much of it the foot is in the air. */
const step = { lasts: 1.6, inTheAir: 0.24, high: 0.42 } as const;
/** The order in which it lifts its feet: never two at the same time, as cows do. */
const turns = [0, 0.5, 0.75, 0.25] as const;

const isUp = (seconds: number) => smoothstep(beats.shakes, beats.rises, seconds);
const isDown = (seconds: number) => smoothstep(beats.walks, beats.sits - 0.4, seconds);

export interface GranaryPose {
  /** The middle of its floor. */
  readonly at: Point3;
  readonly turn: number;
  /** To the sides and forward. */
  readonly roll: number;
  readonly nod: number;
  readonly feet: readonly Point3[];
  readonly knees: readonly Point3[];
  /** From 0 to 1: how much it has woken up. */
  readonly awake: number;
}

/** How far round its clearing it is, from 0 to 1. */
function walkedAt(seconds: number): number {
  const amount = Math.min(1, Math.max(0, (seconds - beats.rises) / (beats.walks - beats.rises)));
  // It starts and stops softly
  return amount - (Math.sin(amount * Math.PI * 2) / (Math.PI * 2)) * 0.35;
}

/** Where its middle is on the ground, and where it looks: always towards where it goes. */
function spotAt(walked: number): { readonly x: number; readonly z: number; readonly turn: number } {
  const angle = home.angle - walked * Math.PI * 2;
  const x = clearing.x + Math.cos(angle) * lap.east;
  const z = clearing.z + Math.sin(angle) * lap.south - lap.south;
  const [east, south] = [Math.sin(angle) * lap.east, -Math.cos(angle) * lap.south];
  const forward = Math.atan2(east, south);
  // At both ends of the walk it turns to its place, or from it
  const own = smoothstep(0, 0.09, walked) * (1 - smoothstep(0.91, 1, walked));
  const towards = walked > 0.5 ? Math.PI * 2 : 0;
  const shortest = Math.atan2(Math.sin(forward), Math.cos(forward));
  const whole = shortest < 0 ? shortest + Math.PI * 2 : shortest;
  return { x, z, turn: towards + (whole - towards) * own };
}

function hipAt(index: number, walked: number): readonly [x: number, z: number] {
  const [x, z] = hips[index] ?? [0, 0];
  const { x: east, z: south, turn } = spotAt(walked);
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  return [east + x * cos + z * sin, south - x * sin + z * cos];
}

/** Where a foot is. It stays on the ground while the rest goes on, and then it catches up. */
function footAt(index: number, seconds: number): Point3 {
  const [homeX, homeZ] = hipAt(index, 0);
  const since = seconds - beats.rises;
  if (since <= 0 || seconds >= beats.walks) {
    const [x, z] = seconds >= beats.walks ? hipAt(index, 1) : [homeX, homeZ];
    return { x, y: 0, z };
  }
  const cycle = since / step.lasts - (turns[index] ?? 0);
  const whole = Math.floor(cycle);
  const part = cycle - whole;
  /** Where the hip will be in the middle of the time that this foot spends on the ground. */
  const planted = (turn: number) => {
    const starts = beats.rises + (turn + (turns[index] ?? 0)) * step.lasts;
    // Before the first step it is at home, and the last one takes it there
    if (starts < beats.rises) return hipAt(index, 0);
    if (starts > beats.walks - step.lasts * (1 + step.inTheAir)) return hipAt(index, 1);
    const middle = starts + step.lasts * (step.inTheAir + (1 - step.inTheAir) / 2);
    return hipAt(index, walkedAt(Math.min(beats.walks, Math.max(beats.rises, middle))));
  };
  const [from, to] = [planted(whole - 1), planted(whole)];
  const amount = smoothstep(0, step.inTheAir, part);
  const lifted = part < step.inTheAir ? Math.sin((part / step.inTheAir) * Math.PI) : 0;
  return {
    x: from[0] + (to[0] - from[0]) * amount,
    y: lifted * step.high,
    z: from[1] + (to[1] - from[1]) * amount,
  };
}

export function granaryAt(seconds: number): GranaryPose {
  const awake = isUp(seconds) * (1 - isDown(seconds));
  const walked = walkedAt(seconds);
  const { x, z, turn } = spotAt(walked);
  const moves =
    smoothstep(beats.rises, beats.rises + 1, seconds) *
    (1 - smoothstep(beats.walks - 1, beats.walks, seconds));
  const shakes =
    smoothstep(0, 0.3, seconds) * (1 - smoothstep(beats.shakes, beats.shakes + 0.5, seconds));
  const beat = ((seconds - beats.rises) / step.lasts) * Math.PI * 2;
  const height =
    heights.low +
    (heights.high - heights.low) * awake +
    Math.sin(beat * 2) * 0.05 * moves +
    Math.abs(Math.sin(seconds * 34)) * 0.025 * shakes;
  const at: Point3 = { x, y: height, z };
  const feet = hips.map((_, index) => footAt(index, seconds));
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  const knees = feet.map((foot, index) => {
    const [hipX, hipZ] = hipAt(index, walked);
    const isBehind = (hips[index]?.[1] ?? 0) < 0;
    // The knees of the front look back, and the ones behind forward, as in any animal of four legs
    const bends = (isBehind ? 0.36 : -0.3) * awake;
    const middle = { x: (foot.x + hipX) / 2, z: (foot.z + hipZ) / 2 };
    return {
      x: middle.x + sin * bends,
      y: foot.y + (height - foot.y) * (0.5 + 0.06 * awake),
      z: middle.z + cos * bends,
    };
  });
  return {
    at,
    turn,
    roll: Math.sin(beat) * 0.035 * moves + Math.sin(seconds * 41) * 0.012 * shakes,
    nod: Math.sin(beat * 2 + 0.8) * 0.02 * moves,
    feet,
    knees,
    awake,
  };
}

/** When a foot touches the ground, for who hears it. */
export function landsAt(seconds: number, elapsed: number): number | null {
  if (seconds < beats.rises || seconds > beats.walks) return null;
  const found = turns.findIndex((turn) => {
    const now = (seconds - beats.rises) / step.lasts - turn;
    const before = now - elapsed / step.lasts;
    const landed = (cycle: number) => Math.floor(cycle - step.inTheAir);
    return landed(now) > landed(before);
  });
  return found < 0 ? null : found;
}

/** Whether it can throw corn: only on its legs, and never at its own feet. */
export const isArmed = (seconds: number) => seconds > beats.rises + 1 && seconds < beats.walks - 1;
