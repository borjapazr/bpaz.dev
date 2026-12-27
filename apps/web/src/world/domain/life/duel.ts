import type { Point3 } from '../camera.ts';
import { smoothstep } from '../entrance/timeline.ts';
import { add, mix, rotate, turnAround } from '../vector.ts';
import { type Brother, tall } from './game.ts';
import {
  body,
  drop,
  handOf,
  type Mark,
  type Part,
  type Pose,
  rehearse,
  type Stance,
} from './pose.ts';

/**
 * At night, with two pieces of pipe and a lot of imagination. The marks are from the middle of the back
 * line of the court, as in the game.
 */

/** A pose, and how much the wrist bends the sword: 0 across the forearm, and more along it. */
interface Guard extends Pose {
  readonly wrist: number;
}

const calm = { yaw: 0, pitch: 0 } as const;
const guards = {
  ready: {
    right: [0.28, 0.75, 1.15, 0.55],
    left: [0.18, 0.72, 1.2, 0.7],
    crouch: 0.3,
    lean: 0.12,
    wrist: 0.25,
    ...calm,
  },
  raised: {
    right: [0.4, 2.35, 1.15, 0.4],
    left: [0.3, 2.2, 1.2, 0.6],
    crouch: 0.2,
    lean: -0.12,
    wrist: 0.1,
    ...calm,
  },
  blow: {
    right: [-0.05, 1.35, 0.35, 0.5],
    left: [0.15, 1.2, 0.5, 0.6],
    crouch: 0.42,
    lean: 0.3,
    wrist: 0.55,
    ...calm,
  },
  low: {
    right: [0, 0.65, 0.55, 0.4],
    left: [0.4, 0.4, 0.5, 0.1],
    crouch: 0.5,
    lean: 0.3,
    wrist: 0.75,
    ...calm,
  },
  open: {
    right: [1.35, 0.5, 0.45, -0.3],
    left: [0.7, 0.5, 0.5, 0],
    crouch: 0.35,
    lean: 0.1,
    wrist: 0.5,
    ...calm,
  },
  salute: {
    right: [0.15, 0.7, 1.75, 0.6],
    left: [0.12, 0, 0.2, 0],
    crouch: 0,
    lean: 0,
    wrist: 0,
    ...calm,
  },
} as const satisfies Record<string, Guard>;
type GuardName = keyof typeof guards;

const middle = [0, 2.4] as const;
const mark = (
  at: number,
  x: number,
  z: number,
  guard: GuardName,
  faces: Mark['faces'] = 'other',
): Mark & { readonly guard: GuardName } => ({
  at,
  x: middle[0] + x,
  z: middle[1] + z,
  pose: guards[guard],
  guard,
  faces,
});

export const boutTakes = 14;
/** When the swords meet. In the third one they stay together, and push. */
export const clashes = [1.6, 2.3, 3, 4.9, 7.1, 7.8, 10.6, 11.3] as const;
/** From when and until when they push. */
const lock = [4.9, 6] as const;

const mauro = {
  marks: [
    mark(0, 1.05, 0.1, 'salute'),
    mark(0.7, 1, 0.1, 'ready'),
    mark(1.3, 0.72, 0.1, 'raised'),
    mark(1.6, 0.52, 0.08, 'blow'),
    mark(1.95, 0.5, 0.05, 'open'),
    mark(2.3, 0.35, 0.05, 'low'),
    mark(2.65, 0.3, 0.02, 'raised'),
    mark(3, 0.12, 0, 'blow'),
    mark(3.7, 0.45, 0.35, 'ready'),
    mark(4.55, 0.4, 0.5, 'raised'),
    mark(4.9, 0.3, 0.42, 'blow'),
    mark(6, 0.1, 0.3, 'blow'),
    mark(6.5, 0.75, 0.55, 'open'),
    mark(7.1, 0.42, 0.42, 'low'),
    mark(7.45, 0.45, 0.4, 'raised'),
    mark(7.8, 0.36, 0.3, 'blow'),
    // Over his brother, and behind him
    mark(8.5, 0.62, 0.55, 'ready'),
    mark(8.8, 0.62, 0.55, 'ready'),
    mark(9.6, -1.25, -0.5, 'open', 'way'),
    mark(10.1, -1.2, -0.5, 'raised'),
    mark(10.6, -0.82, -0.3, 'blow'),
    mark(10.95, -0.8, -0.3, 'raised'),
    mark(11.3, -0.7, -0.25, 'blow'),
    mark(12, -1.1, 0.5, 'ready'),
    mark(13.2, 0.2, 1.25, 'ready'),
    mark(boutTakes, 1.05, 0.1, 'salute'),
  ],
  leaps: [{ at: 8.8, lasts: 0.8, high: 1.55 }],
} satisfies Part;

const borja = {
  marks: [
    mark(0, -1.05, -0.1, 'salute'),
    mark(0.7, -1, -0.1, 'ready'),
    mark(1.3, -0.75, -0.1, 'ready'),
    mark(1.6, -0.58, -0.08, 'blow'),
    mark(1.95, -0.68, -0.1, 'raised'),
    mark(2.3, -0.75, -0.1, 'low'),
    mark(2.65, -0.85, -0.15, 'open'),
    mark(3, -0.98, -0.18, 'blow'),
    mark(3.7, -0.8, -0.4, 'ready'),
    mark(4.55, -0.72, -0.4, 'open'),
    mark(4.9, -0.7, -0.35, 'blow'),
    mark(6, -0.9, -0.42, 'blow'),
    mark(6.5, -0.6, -0.4, 'raised'),
    mark(7.1, -0.62, -0.35, 'low'),
    mark(7.45, -0.62, -0.38, 'open'),
    mark(7.8, -0.7, -0.4, 'blow'),
    mark(8.6, -0.3, 0, 'raised'),
    mark(9.2, -0.3, 0.05, 'low'),
    mark(10.1, 0, 0.2, 'open'),
    mark(10.6, 0.22, 0.3, 'blow'),
    mark(10.95, 0.25, 0.3, 'raised'),
    mark(11.3, 0.38, 0.35, 'blow'),
    mark(12, 0.55, -0.4, 'ready'),
    mark(13.2, -0.5, -0.8, 'ready'),
    mark(boutTakes, -1.05, -0.1, 'salute'),
  ],
  leaps: [],
} satisfies Part;

const parts = { mauro, borja } as const;
const actors: Readonly<Record<Brother, (seconds: number) => Stance>> = {
  mauro: rehearse(mauro, borja),
  borja: rehearse(borja, mauro),
};
export const fencerAt = (who: Brother, seconds: number): Stance => actors[who](seconds);

/** How much the wrist of each one bends at a moment. */
export function wristAt(who: Brother, seconds: number): number {
  const { marks } = parts[who];
  const next = Math.max(
    1,
    marks.findIndex(({ at }) => at > seconds),
  );
  const [one, other] = [marks[next - 1], marks[next]];
  if (!one || !other) return 0;
  const [from, to] = [guards[one.guard].wrist, guards[other.guard].wrist];
  return from + (to - from) * smoothstep(one.at, other.at, seconds);
}

export const blade = { from: 0.09, long: 0.74 } as const;

/** From the hand to the tip of a sword. */
export function bladeAt(who: Brother, seconds: number): readonly [hand: Point3, tip: Point3] {
  const stance = fencerAt(who, seconds);
  const { turn, pose } = stance;
  const [away, forward, bend, inwards] = pose.right;
  const wrist = wristAt(who, seconds);
  const inHand: Point3 = { x: 0, y: -Math.sin(wrist), z: Math.cos(wrist) };
  const [east, up, south] = [
    { x: 1, y: 0, z: 0 },
    { x: 0, y: 1, z: 0 },
    { x: 0, y: 0, z: 1 },
  ];
  const onElbow = rotate(turnAround(east, -bend), rotate(turnAround(south, inwards), inHand));
  const onShoulder = rotate(turnAround(east, -forward), rotate(turnAround(south, -away), onElbow));
  const way = rotate(turnAround(up, turn), rotate(turnAround(east, pose.lean), onShoulder));
  const hand = handOf(stance, 'right', tall[who]);
  return [hand, add(hand, way, blade.from + blade.long)];
}

/** Where both swords are closest to each other, more or less: the sparks come from there. */
export function clashAt(seconds: number): Point3 {
  const [mine, yours] = [bladeAt('mauro', seconds), bladeAt('borja', seconds)];
  return mix(mix(mine[0], mine[1], 0.62), mix(yours[0], yours[1], 0.62), 0.5);
}

/** The light of a blow, from 0 to 1. While they push it does not go out. */
export function flashAt(seconds: number): number {
  const blows = clashes.reduce((most, at) => {
    const since = seconds - at;
    return since < 0 || since > 0.4 ? most : Math.max(most, (1 - since / 0.4) ** 2);
  }, 0);
  const pushes = seconds > lock[0] && seconds < lock[1] ? 0.45 + 0.2 * Math.sin(seconds * 31) : 0;
  return Math.max(blows, pushes);
}

/** From the feet to the top of the head, with bent knees. */
export const heightOf = (who: Brother, stance: Stance) =>
  tall[who] * (body.neck + 0.26 - drop(stance.pose));
