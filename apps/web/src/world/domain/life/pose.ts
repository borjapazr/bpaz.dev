import type { Point3 } from '../camera.ts';
import { smoothstep } from '../entrance/timeline.ts';
import { add, rotate, turnAround } from '../vector.ts';

/** How an arm is: away from the body, forward, how much the elbow bends, and how much inwards. */
export type Arm = readonly [away: number, forward: number, bend: number, inwards: number];

export type Legs = readonly [
  leftHip: number,
  leftKnee: number,
  rightHip: number,
  rightKnee: number,
];

/** How somebody is, from the hips up. In radians. */
export interface Pose {
  readonly left: Arm;
  readonly right: Arm;
  /** How much the knees bend. */
  readonly crouch: number;
  /** For who does not have both feet on the ground: how much each leg goes forward and bends. */
  readonly legs?: Legs;
  /** How much the back leans forward. */
  readonly lean: number;
  /** Where the face looks, from where the body does: to the side and up. */
  readonly yaw: number;
  readonly pitch: number;
}

/** Somebody at a place of the map, in a pose. The height is the one of the ground. */
export interface Stance extends Point3 {
  /** How far their feet are from the ground. */
  readonly up: number;
  readonly turn: number;
  /** On their back, with their feet where they would stand. */
  readonly lies?: boolean;
  readonly pose: Pose;
  /** Where in its step each leg is, and from 0, standing, to 1, at full pace. */
  readonly stride: number;
  readonly effort: number;
}

/** Where people bend: the figures of `art/pieces` have their joints here. In metres of a small person. */
export const body = {
  hip: 0.4,
  knee: 0.2,
  neck: 0.672,
  shoulder: { aside: 0.128, up: 0.603 },
  upperArm: 0.155,
  /** From the elbow to the palm. */
  foreArm: 0.19,
} as const;

const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;
const mixArms = (one: Arm, other: Arm, amount: number): Arm => [
  mix(one[0], other[0], amount),
  mix(one[1], other[1], amount),
  mix(one[2], other[2], amount),
  mix(one[3], other[3], amount),
];

/** With both feet on the ground, each knee bends twice as much as its hip. */
export const legsOf = ({ crouch, legs }: Pose): Legs =>
  legs ?? [crouch, crouch * 2, crouch, crouch * 2];

export const mixPoses = (one: Pose, other: Pose, amount: number): Pose => ({
  left: mixArms(one.left, other.left, amount),
  right: mixArms(one.right, other.right, amount),
  ...(one.legs || other.legs ? { legs: mixArms(legsOf(one), legsOf(other), amount) } : {}),
  crouch: mix(one.crouch, other.crouch, amount),
  lean: mix(one.lean, other.lean, amount),
  yaw: mix(one.yaw, other.yaw, amount),
  pitch: mix(one.pitch, other.pitch, amount),
});

/** With both feet flat on the ground, bent knees bring the hips down. */
export const drop = ({ crouch }: Pose) => body.hip * (1 - Math.cos(crouch));

const east: Point3 = { x: 1, y: 0, z: 0 };
const upwards: Point3 = { x: 0, y: 1, z: 0 };
const south: Point3 = { x: 0, y: 0, z: 1 };

/** Where the palm of a hand is on the map, for somebody of this size. */
export function handOf(
  { x, y, z, up, turn, pose }: Stance,
  side: 'left' | 'right',
  size: number,
): Point3 {
  const way = side === 'left' ? 1 : -1;
  const [away, forward, bend, inwards] = pose[side];
  const onShoulder = (point: Point3) =>
    rotate(turnAround(east, -forward), rotate(turnAround(south, way * away), point));
  const onElbow = (point: Point3) =>
    rotate(turnAround(east, -bend), rotate(turnAround(south, -way * inwards), point));
  const palm = onShoulder(
    add({ x: 0, y: -body.upperArm, z: 0 }, onElbow({ x: 0, y: -body.foreArm, z: 0 })),
  );
  const fromHip = add({ x: way * body.shoulder.aside, y: body.shoulder.up - body.hip, z: 0 }, palm);
  const standing = add(
    { x: 0, y: body.hip - drop(pose), z: 0 },
    rotate(turnAround(east, pose.lean), fromHip),
  );
  return add({ x, y: y + up, z }, rotate(turnAround(upwards, turn), standing), size);
}

/** Where the instep of a foot is: what a ball is kicked with. */
export function footOf(
  { x, y, z, up, turn, pose }: Stance,
  side: 'left' | 'right',
  size: number,
): Point3 {
  const [leftHip, leftKnee, rightHip, rightKnee] = legsOf(pose);
  const [hip, knee] = side === 'left' ? [leftHip, leftKnee] : [rightHip, rightKnee];
  const shin = rotate(turnAround(east, knee), { x: 0, y: 0.075 - body.knee, z: 0.075 });
  const leg = rotate(turnAround(east, -hip), add(shin, { x: 0, y: body.knee - body.hip, z: 0 }));
  const foot = add(leg, { x: side === 'left' ? 0.057 : -0.057, y: body.hip - drop(pose), z: 0 });
  return add({ x, y: y + up, z }, rotate(turnAround(upwards, turn), foot), size);
}

/** What somebody does at a moment of a scene. */
export interface Mark {
  readonly at: number;
  /** From the middle of the scene, to the east and to the south. */
  readonly x: number;
  readonly z: number;
  readonly pose: Pose;
  /** What they look at: a point of the scene, the other one, or where they go. */
  readonly faces: readonly [x: number, z: number] | 'other' | 'way';
}

export interface Leap {
  readonly at: number;
  readonly lasts: number;
  readonly high: number;
}

/** Everything that one of them does, from the beginning to the end. It ends as it begins. */
export interface Part {
  readonly marks: readonly Mark[];
  readonly leaps: readonly Leap[];
}

type Spot = readonly [x: number, z: number];

const slope = (before: Mark, after: Mark, axis: 'x' | 'z') =>
  (after[axis] - before[axis]) / Math.max(0.01, after.at - before.at);

const isStop = (a: Mark, b: Mark) => a.x === b.x && a.z === b.z;

/** Which marks a moment is between, and how far from one to the other. */
function around(marks: readonly Mark[], seconds: number) {
  const last = Math.max(0, marks.length - 2);
  const found = marks.findIndex((mark, index) => index > 0 && mark.at > seconds) - 1;
  const index = found < 0 ? last : found;
  const [one, other] = [marks[index], marks[index + 1]];
  if (!one || !other) throw new Error('A part needs at least two marks');
  const amount = Math.min(1, Math.max(0, (seconds - one.at) / (other.at - one.at)));
  return { one, other, amount, before: marks[index - 1] ?? one, after: marks[index + 2] ?? other };
}

/** A smooth way through the marks. Who has two marks at the same place stops there. */
export function spotAt(marks: readonly Mark[], seconds: number): Spot {
  const { one, other, amount: t, before, after } = around(marks, seconds);
  const lasts = other.at - one.at;
  const along = (axis: 'x' | 'z') => {
    if (isStop(one, other)) return one[axis];
    const leaves = isStop(before, one) ? 0 : slope(before, other, axis);
    const arrives = isStop(other, after) ? 0 : slope(one, after, axis);
    const [t2, t3] = [t * t, t * t * t];
    return (
      (2 * t3 - 3 * t2 + 1) * one[axis] +
      (t3 - 2 * t2 + t) * lasts * leaves +
      (3 * t2 - 2 * t3) * other[axis] +
      (t3 - t2) * lasts * arrives
    );
  };
  return [along('x'), along('z')];
}

const shortest = (from: number, to: number) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
/** Metres of two steps, for somebody of the size of the map. */
const stride = 1.15;
/** From this many metres per second they run. */
const runs = 1.5;
/** How often the way is measured to know how many steps it takes. */
const each = 0.05;

const heightOf = (leaps: readonly Leap[], seconds: number) =>
  leaps.reduce((highest, { at, lasts, high }) => {
    const part = (seconds - at) / lasts;
    return part <= 0 || part >= 1 ? highest : Math.max(highest, high * 4 * part * (1 - part));
  }, 0);

/** Teaches a part: how somebody is at each second of it, next to who plays with them. */
export function rehearse(part: Part, other: Part): (seconds: number) => Stance {
  const { marks, leaps } = part;
  const lasts = marks.at(-1)?.at ?? 0;
  const walked = [0];
  for (let seconds = each; seconds <= lasts + each; seconds += each) {
    const [x, z] = spotAt(marks, seconds);
    const [fromX, fromZ] = spotAt(marks, seconds - each);
    walked.push((walked.at(-1) ?? 0) + Math.hypot(x - fromX, z - fromZ));
  }
  return (seconds) => {
    const [x, z] = spotAt(marks, seconds);
    const [aheadX, aheadZ] = spotAt(marks, Math.min(lasts, seconds + 0.12));
    const [behindX, behindZ] = spotAt(marks, Math.max(0, seconds - 0.12));
    const [otherX, otherZ] = spotAt(other.marks, seconds);
    const speed = Math.hypot(aheadX - behindX, aheadZ - behindZ) / 0.24;
    const { one, other: next, amount } = around(marks, seconds);
    const towards = ({ faces }: Mark) => {
      if (faces === 'other') return Math.atan2(otherX - x, otherZ - z);
      if (faces !== 'way') return Math.atan2(faces[0] - x, faces[1] - z);
      return speed > 0.05
        ? Math.atan2(aheadX - behindX, aheadZ - behindZ)
        : Math.atan2(otherX - x, otherZ - z);
    };
    const ease = smoothstep(0, 1, amount);
    const turn = towards(one);
    const index = seconds / each;
    const [low, high] = [walked[Math.floor(index)] ?? 0, walked[Math.floor(index) + 1] ?? 0];
    return {
      x,
      y: 0,
      z,
      up: heightOf(leaps, seconds),
      turn: turn + shortest(turn, towards(next)) * ease,
      pose: mixPoses(one.pose, next.pose, ease),
      stride: (mix(low, high, index % 1) / stride) * Math.PI * 2,
      effort: Math.min(1, speed / runs),
    };
  };
}
