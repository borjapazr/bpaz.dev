import type { Point3 } from '../camera.ts';
import { smoothstep } from '../entrance/timeline.ts';
import { add } from '../vector.ts';
import { type Glance, handUp } from './greeting.ts';
import { handOf, mixPoses, type Pose, type Stance } from './pose.ts';
import { arcIn, burnsAt } from './welder.ts';

/** How tall whoever works in the shed is, next to his model. */
export const workerTall = 1.3;
/** The floor of the shed: `art/pieces/village.py` says how high it is. */
const floor = 4.631;
/** Where iron meets iron: the breast of the magpie of `art/lib/frades/yard.py`. */
export const joint: Point3 = { x: 39.06, y: floor + 0.86, z: -12.19 };
/** From the joint to the floor. */
export const drop = joint.y - floor;
/** The end of the rod, from the palm, when the arm hangs. See `torch` in `art/pieces/father.py`. */
const rod = 0.2;

export type Work = 'welds' | 'sweeps' | 'carries' | 'sleeps';

/** What each hour asks for. From one o'clock to seven there is only a lamp. */
const day: readonly (readonly [until: number, work: Work])[] = [
  [1, 'welds'],
  [7, 'sleeps'],
  [9.5, 'carries'],
  [13.5, 'welds'],
  [15, 'sweeps'],
  [20.5, 'welds'],
  [21.5, 'carries'],
  [24, 'welds'],
];

/** What he does at an hour. With rain, everything is under the roof. */
export function workAt(hour: number, rain: number): Work {
  const work = day.find(([until]) => hour < until)?.[1] ?? 'welds';
  return work === 'carries' && rain > 0.3 ? 'sweeps' : work;
}

export interface Worker extends Stance {
  /** From 0, on his face, to 1, over his head. */
  readonly mask: number;
  readonly holds: 'torch' | 'broom' | 'bucket' | null;
}

const standing: Pose = {
  left: [0.12, 0, 0.24, 0.05],
  right: [0.12, 0, 0.24, 0.05],
  crouch: 0,
  lean: 0,
  yaw: 0,
  pitch: 0,
};

/** Both hands on the torch, almost: one takes it and the other one says where. */
const welding: Pose = {
  left: [0.02, 0.86, 0.62, 0.5],
  right: [0.04, 0.9, 0.58, 0.12],
  crouch: 0.12,
  lean: 0.12,
  yaw: 0,
  pitch: -0.14,
};

/** A step back, a hand on the hip and the head to one side. */
const looking: Pose = {
  left: [0.72, -0.18, 1.62, 1.1],
  right: [0.12, 0.12, 0.5, 0.1],
  crouch: 0,
  lean: -0.04,
  yaw: 0.1,
  pitch: 0.08,
};

const west = -Math.PI / 2 - 0.08;

/** Where the end of the rod is, from his feet, with his arm that much forward. */
function tipAt(forward: number): Point3 {
  const [away, , bend, inwards] = welding.right;
  const pose: Pose = { ...welding, right: [away, forward, bend, inwards] };
  const at: Stance = { x: 0, y: 0, z: 0, up: 0, turn: west, pose, stride: 0, effort: 0 };
  const palm = handOf(at, 'right', workerTall);
  const slope = forward + bend - welding.lean;
  const ahead = Math.sin(slope) * rod * workerTall;
  return add(palm, {
    x: Math.sin(west) * ahead,
    y: -Math.cos(slope) * rod * workerTall,
    z: Math.cos(west) * ahead,
  });
}

/** His arm goes up until the rod is as high as the joint, and then he comes near enough. */
const reaches = (() => {
  let [low, high] = [0.4, 1.8];
  for (let step = 0; step < 24; step++) {
    const middle = (low + high) / 2;
    if (tipAt(middle).y < drop) low = middle;
    else high = middle;
  }
  return low;
})();
const tip = tipAt(reaches);
export const weldsFrom: Point3 = { x: joint.x - tip.x, y: floor, z: joint.z - tip.z };
const atIt: Pose = {
  ...welding,
  left: [welding.left[0], reaches - 0.04, welding.left[2], welding.left[3]],
  right: [welding.right[0], reaches, welding.right[2], welding.right[3]],
};

const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;

function weldingAt(seconds: number): Worker {
  const down = burnsAt(seconds, 0.55, 0.5);
  const back = 1 - down;
  const shakes = arcIn(seconds) * 0.004;
  const pose = mixPoses(looking, atIt, down);
  return {
    // A step, and not a jump: he goes back to see it whole
    x: weldsFrom.x + back * 0.26 + Math.sin(seconds * 41) * shakes,
    y: floor,
    z: weldsFrom.z + back * 0.07,
    up: 0,
    turn: west,
    pose: { ...pose, yaw: pose.yaw + back * Math.sin(seconds * 0.7) * 0.18 },
    stride: back * Math.PI,
    effort: Math.sin(Math.min(1, back) * Math.PI) * 0.5,
    mask: back,
    holds: 'torch',
  };
}

const front = { z: -11.35, from: 38, to: 40 } as const;
const sweepTakes = 26;

/** From one post to the other and back, with four strokes at each step. */
function sweepingAt(seconds: number): Worker {
  const part = ((seconds % sweepTakes) + sweepTakes) % sweepTakes;
  const there = part < sweepTakes / 2;
  const along = there ? (part * 2) / sweepTakes : 2 - (part * 2) / sweepTakes;
  const stroke = Math.sin(seconds * 3.1);
  const turns = smoothstep(0, 1.4, part % (sweepTakes / 2));
  const way = there ? 1 : -1;
  return {
    x: mix(front.from, front.to, along),
    y: floor,
    z: front.z,
    up: 0,
    turn: way * mix(-1.2, 1.2, turns),
    pose: {
      left: [0.1, 0.62 + stroke * 0.2, 0.9, 0.5],
      right: [0.12, 0.42 + stroke * 0.3, 0.72, 0.32],
      crouch: 0.08,
      lean: 0.16,
      yaw: stroke * 0.14,
      pitch: -0.36,
    },
    stride: seconds * 1.55,
    effort: 0.3,
    mask: 1,
    holds: 'broom',
  };
}

/** From the silo to the door of the barn, by the front of the shed. */
const way: readonly (readonly [x: number, z: number])[] = [
  [37.05, -12.6],
  [37.1, -11],
  [38.2, -10.55],
  [40.4, -10.55],
  [41.1, -11.4],
  [41.25, -13.5],
];
const lengths = way.slice(1).map(([x, z], index) => {
  const [fromX, fromZ] = way[index] ?? [x, z];
  return Math.hypot(x - fromX, z - fromZ);
});
const whole = lengths.reduce((sum, length) => sum + length, 0);

function onTheWay(metres: number): { x: number; z: number; turn: number } {
  let left = Math.min(whole - 1e-4, Math.max(0, metres));
  for (const [index, length] of lengths.entries()) {
    const [one, other] = [way[index], way[index + 1]];
    if (!one || !other) break;
    if (left <= length) {
      const part = left / length;
      return {
        x: mix(one[0], other[0], part),
        z: mix(one[1], other[1], part),
        turn: Math.atan2(other[0] - one[0], other[1] - one[1]),
      };
    }
    left -= length;
  }
  return { x: way[0]?.[0] ?? 0, z: way[0]?.[1] ?? 0, turn: 0 };
}

const pace = 0.62;
const works = 3.2;
export const roundOfTheBucket = 2 * (whole / pace + works);

/** He fills it, takes it, empties it and comes back with less weight. */
function carryingAt(seconds: number): Worker {
  const time = ((seconds % roundOfTheBucket) + roundOfTheBucket) % roundOfTheBucket;
  const half = roundOfTheBucket / 2;
  const isFull = time < half;
  const since = isFull ? time : time - half;
  const bends = smoothstep(0, 0.7, since) * (1 - smoothstep(works - 0.8, works, since));
  const metres = Math.max(0, since - works) * pace;
  const isWalking = since > works;
  const spot = onTheWay(isFull ? metres : whole - metres);
  const stride = ((metres / 1.02) * Math.PI * 2) % (Math.PI * 200);
  const swing = isWalking ? Math.sin(stride) : 0;
  const weight = isFull ? 1 : 0.2;
  const walking: Pose = {
    left: [0.16 + weight * 0.22, swing * 0.4, 0.3, 0.05],
    right: [0.16, -swing * 0.12, 0.08, 0],
    crouch: 0.03,
    lean: 0.04,
    yaw: 0,
    pitch: -0.05,
  };
  const bent: Pose = {
    left: [0.1, 0.5, 0.5, 0.2],
    right: [0.14, 0.72 + Math.sin(seconds * 5) * 0.12, 0.3, 0.1],
    crouch: 0.5,
    lean: 0.5,
    yaw: 0,
    pitch: -0.3,
  };
  // Turning round takes the time of standing up
  const comesFrom = isFull ? spot.turn : spot.turn + Math.PI;
  return {
    ...spot,
    y: isWalking ? 4.6 : 4.6,
    up: 0,
    turn: comesFrom + (isWalking ? 0 : Math.PI * (1 - smoothstep(works - 0.9, works, since))),
    pose: mixPoses(walking, bent, bends),
    stride,
    effort: isWalking ? 0.55 : 0,
    mask: 1,
    holds: 'bucket',
  };
}

/** Whoever has come, for who wants to say hello. */
export interface Visitor {
  readonly glance: Glance;
  readonly away: number;
  /** Seconds since somebody touched him. Infinity, if nobody has. */
  readonly sinceTouched: number;
}

/** What he does at a moment of an hour. Null while he sleeps. */
export function workerAt(work: Work, seconds: number): Worker | null {
  if (work === 'sleeps') return null;
  return { welds: weldingAt, sweeps: sweepingAt, carries: carryingAt }[work](seconds);
}

const helloTakes = 4;

/** He stops, lifts the mask and says hello to who has touched him. */
export function answers(
  worker: Worker,
  { glance, sinceTouched }: Visitor,
  seconds: number,
): Worker {
  if (sinceTouched > helloTakes) return worker;
  const stops =
    smoothstep(0, 0.35, sinceTouched) *
    (1 - smoothstep(helloTakes - 0.6, helloTakes, sinceTouched));
  const up = handUp(sinceTouched + 0.35);
  const hello: Pose = {
    ...standing,
    left: [0.14 + up * 2.1, 0.1, 0.3 + up * 0.25, up * (-0.35 + Math.sin(seconds * 8.5) * 0.34)],
    yaw: glance.yaw,
    pitch: glance.pitch,
  };
  return {
    ...worker,
    pose: mixPoses(worker.pose, hello, stops),
    effort: worker.effort * (1 - stops),
    mask: Math.max(worker.mask, stops),
  };
}
