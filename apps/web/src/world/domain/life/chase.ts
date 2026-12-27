import type { Point3 } from '../camera.ts';
import { smoothstep } from '../entrance/timeline.ts';
import { add, mix } from '../vector.ts';
import { mixPoses, type Pose, type Stance } from './pose.ts';

/**
 * Somebody with a hat finds a torc of gold in the hillfort, and takes it. The rock over the wall has its
 * own opinion. They go round the top of the wall, one behind the other, and it ends at the gate.
 */

/** The middle of the hillfort, and the top of its wall: a person fits, and a stone too. */
const fort = { x: -29.275, z: 18.4, wall: 4.25, top: 5.25, ground: 4.49 } as const;
export const boulderRadius = 0.4;
export const plinth = { x: -26.45, y: fort.ground, z: 19.75, turn: 1.25 } as const;
const tall = 1.12;

const degrees = Math.PI / 180;
const onWall = (angle: number, height: number, far: number = fort.wall): Point3 => ({
  x: fort.x + Math.cos(angle * degrees) * far,
  y: height,
  z: fort.z + Math.sin(angle * degrees) * far,
});

/** Seconds of each thing. */
const beats = {
  takes: 0.9,
  sinks: 1.3,
  hears: 1.5,
  leaves: 2.1,
  jumps: 2.75,
  onTop: 3.2,
  /** He gets to the end of the wall, and there is nothing after it. */
  leaps: 7.7,
  lands: 8.3,
  stops: 9,
  sits: 10.2,
  misses: 11,
  kneels: 11.9,
  reaches: 12.6,
  has: 13.3,
  stands: 14.2,
  wears: 14.8,
  walks: 15.8,
  gone: 21,
} as const;
const stone = { moves: 1.5, falls: 2.85, onWall: 3.64, ends: 8.05, stuck: 8.75 } as const;
/** From the first wall that he steps on to the last one, in degrees: 90 is the south. */
const run = { from: 52, to: 319 } as const;
const stoneRun = { from: 66, to: 320 } as const;

export const chaseTakes = beats.gone;
/** When the stone hits something, and how hard. */
export const blows: readonly (readonly [at: number, strength: number])[] = [
  [stone.onWall, 0.7],
  [stone.stuck, 0.9],
];
/** While it rolls over the wall it is heard all the time. */
export const isRolling = (seconds: number) => seconds > stone.onWall && seconds < stone.ends;

/** From when he falls on it until he has walked away with his hat. */
export const isOnTheRoad = (seconds: number) =>
  seconds > beats.leaps - 1.5 && seconds < beats.walks + 1.6;

const perched: Point3 = { x: -26.35, y: 8.02, z: 25.05 };
const edge: Point3 = { x: -26.95, y: 7.86, z: 23.75 };
/** Where the wall opens, after its last stones, which are on the ground. */
const gate = { angle: 363, height: 4.66 } as const;
const outside: Point3 = { x: -24.05, y: 3.74, z: 16.35 };
const besideTheGate: Point3 = { x: -24.2, y: 3.86, z: 17.95 };
/** The hat falls in front of the stone, where it would have been flat a second later. */
const lost: Point3 = { x: -24.52, y: 4.02, z: 18.5 };

/** How far round the wall each one is: he starts fast, and it starts slowly and never gets tired. */
const alongWall = (seconds: number) =>
  run.from +
  (run.to - run.from) * Math.max(0, (seconds - beats.onTop) / (beats.leaps - beats.onTop));
const stoneAlong = (seconds: number) =>
  stoneRun.from +
  (stoneRun.to - stoneRun.from) *
    Math.max(0, (seconds - stone.onWall) / (stone.ends - stone.onWall)) ** 1.12;

export interface BoulderPose {
  readonly at: Point3;
  /** How much it has rolled, in radians, and towards where it goes. */
  readonly rolled: number;
  readonly turn: number;
}

const flight = (from: Point3, to: Point3, amount: number, high: number): Point3 => {
  const straight = mix(from, to, amount);
  return { ...straight, y: straight.y + high * 4 * amount * (1 - amount) };
};

function boulderPlace(seconds: number): Point3 {
  if (seconds < stone.moves) return perched;
  if (seconds < stone.falls) {
    const amount = (seconds - stone.moves) / (stone.falls - stone.moves);
    // It makes up its mind slowly
    return mix(perched, edge, amount ** 2.2);
  }
  const top = fort.top + boulderRadius - 0.05;
  if (seconds < stone.onWall) {
    const amount = (seconds - stone.falls) / (stone.onWall - stone.falls);
    const down = onWall(stoneRun.from, top);
    return { ...mix(edge, down, amount), y: edge.y + (top - edge.y) * amount ** 1.8 };
  }
  if (seconds < stone.ends) {
    const angle = stoneAlong(seconds);
    // After the first blow it still jumps a bit
    const since = seconds - stone.onWall;
    const bounces = Math.abs(Math.sin(since * 7)) * 0.12 * Math.exp(-since * 2.2);
    // The last stones of the wall are lower
    const lower = smoothstep(306, 320, angle) * 0.34;
    return onWall(angle, top + bounces - lower);
  }
  // Down the stones that are left, with two jumps, and into the gate. It is a bit narrower than it
  const amount = Math.min(1, (seconds - stone.ends) / (stone.stuck - stone.ends));
  const from = top - 0.34;
  const jumps = Math.abs(Math.sin(amount * Math.PI * 2)) * 0.2 * (1 - amount);
  return onWall(
    stoneRun.to + (gate.angle - stoneRun.to) * amount,
    from + (gate.height - from) * amount ** 0.8 + jumps,
  );
}

export function boulderAt(seconds: number): BoulderPose {
  const at = boulderPlace(seconds);
  const before = boulderPlace(Math.max(0, seconds - 0.05));
  const travelled =
    seconds < stone.falls
      ? Math.hypot(at.x - perched.x, at.z - perched.z)
      : 1.5 +
        (Math.min(stoneAlong(seconds), stoneRun.to) - stoneRun.from) * degrees * fort.wall +
        Math.max(0, Math.min(seconds, stone.stuck) - stone.ends) * 4.4;
  const [east, south] = [at.x - before.x, at.z - before.z];
  const isStill = Math.hypot(east, south) < 1e-4;
  return {
    at,
    rolled: travelled / boulderRadius,
    turn: isStill ? (seconds < stone.falls ? 3.55 : 1.05) : Math.atan2(east, south),
  };
}

const calm = { crouch: 0, lean: 0, yaw: 0, pitch: 0 } as const;
const poses = {
  /** With his hand over it, as if it was hot. */
  covets: {
    ...calm,
    left: [0.35, 0.95, 0.75, 0.25],
    right: [0.25, 1.05, 0.62, 0.3],
    crouch: 0.42,
    lean: 0.3,
    pitch: -0.12,
  },
  takes: {
    ...calm,
    left: [0.3, 1.2, 0.35, 0.35],
    right: [0.3, 1.2, 0.35, 0.35],
    crouch: 0.3,
    lean: 0.42,
    pitch: -0.1,
  },
  hears: {
    ...calm,
    left: [0.45, 0.3, 0.9, 0.2],
    right: [0.2, 0.5, 1.5, 0.35],
    crouch: 0.15,
    lean: -0.08,
    yaw: 0.5,
    pitch: 0.4,
  },
  leaps: {
    ...calm,
    left: [0.5, 2.5, 0.2, 0],
    right: [0.4, 2.2, 0.35, 0],
    lean: 0.35,
    legs: [0.75, 0.7, -0.55, 0.5],
  },
  lies: {
    ...calm,
    left: [0.5, 2.6, 0.55, 0.2],
    right: [0.6, 2.4, 0.7, 0.2],
    pitch: 0.3,
    legs: [-0.05, 0.12, 0.12, 0.3],
  },
  /** On his knees: where is it. */
  misses: {
    ...calm,
    left: [0.4, 0.4, 0.9, 0.2],
    right: [0.9, 1.5, 2.1, 0.3],
    crouch: 0.62,
    lean: 0.1,
    yaw: 0.3,
  },
  kneels: {
    ...calm,
    left: [0.35, 0.8, 0.5, 0.2],
    right: [0.2, 0.9, 0.7, 0.1],
    crouch: 0.98,
    lean: 0.5,
  },
  reaches: {
    ...calm,
    left: [0.45, 0.8, 0.35, 0.1],
    right: [0.05, 1.5, 0.08, 0],
    crouch: 1.05,
    lean: 0.72,
    yaw: 0.25,
    pitch: 0.2,
  },
  wears: {
    ...calm,
    left: [0.15, 0.1, 0.3, 0.05],
    right: [0.35, 1.9, 1.75, 0.3],
    pitch: 0.05,
  },
  stands: { ...calm, left: [0.15, 0.1, 0.3, 0.05], right: [0.15, 0.6, 1.2, 0.3] },
} as const satisfies Record<string, Pose>;

/** Fast, looking back now and then, with what he has taken against his chest. */
function runs(stride: number, looksBack: number): Pose {
  const swing = Math.sin(stride) * 0.85;
  return {
    left: [0.25, -swing, 1.3, 0.2],
    right: [0.2, 0.45 + swing * 0.2, 1.75, 0.5],
    crouch: 0.14,
    lean: 0.3 - looksBack * 0.1,
    yaw: looksBack * 1.2,
    pitch: 0,
  };
}

export interface ExplorerPose extends Stance {
  /** Forward, until he is lying down. */
  readonly tipped: number;
  /** Where his hat is when it is not on his head. */
  readonly hat: Point3 | null;
  readonly hasTorc: boolean;
}

const facing = (from: Point3, to: Point3) => Math.atan2(to.x - from.x, to.z - from.z);
const standsAt: Point3 = {
  x: plinth.x + Math.sin(plinth.turn) * 0.56,
  y: 4.36,
  z: plinth.z + Math.cos(plinth.turn) * 0.56,
};
const stepsUp: Point3 = { x: -26.2, y: 4.32, z: 20.95 };
/** Where he goes afterwards: along the way of the bikes, and behind the rock. */
const wayOut: readonly Point3[] = [
  besideTheGate,
  { x: -23.6, y: 3.9, z: 19 },
  { x: -23.2, y: 4.08, z: 20.1 },
  { x: -22.9, y: 4.13, z: 21.2 },
  { x: -23.35, y: 4.35, z: 22.75 },
];

const nobody = { up: 0, stride: 0, effort: 0, tipped: 0, hat: null } as const;

/** What he does between two moments, from one pose to another without leaving his place. */
const between = (from: Pose, to: Pose, start: number, end: number, seconds: number): Pose =>
  mixPoses(from, to, smoothstep(start, end, seconds));

function beforeTheRun(seconds: number): ExplorerPose {
  const hasTorc = seconds > beats.takes;
  const looks = facing(standsAt, plinth);
  if (seconds < beats.leaves) {
    const pose =
      seconds < beats.takes
        ? between(poses.covets, poses.takes, 0.1, beats.takes - 0.1, seconds)
        : between(poses.takes, poses.hears, beats.takes, beats.hears, seconds);
    return { ...nobody, ...standsAt, turn: looks, pose, hasTorc };
  }
  const start = onWall(run.from, fort.top);
  if (seconds < beats.jumps) {
    const amount = (seconds - beats.leaves) / (beats.jumps - beats.leaves);
    const stride = amount * Math.PI * 2.4;
    return {
      ...nobody,
      ...mix(standsAt, stepsUp, amount),
      turn: facing(standsAt, stepsUp),
      pose: runs(stride, 0),
      stride,
      effort: 1.2,
      hasTorc,
    };
  }
  const amount = (seconds - beats.jumps) / (beats.onTop - beats.jumps);
  return {
    ...nobody,
    ...flight(stepsUp, start, amount, 0.35),
    turn: facing(stepsUp, start),
    pose: poses.leaps,
    hasTorc,
  };
}

function onTheWall(seconds: number): ExplorerPose {
  const angle = alongWall(seconds);
  const metres = (angle - run.from) * degrees * fort.wall;
  const stride = (metres / 1.35) * Math.PI * 2;
  const lower = smoothstep(306, 319, angle) * 0.3;
  const here = onWall(angle, fort.top - lower);
  return {
    ...nobody,
    ...here,
    up: Math.abs(Math.sin(stride)) * 0.05,
    turn: facing(here, onWall(angle + 4, fort.top)),
    // He should not look back, and he does it twice
    pose: runs(
      stride,
      Math.max(
        smoothstep(4.6, 4.8, seconds) * (1 - smoothstep(5.2, 5.4, seconds)),
        smoothstep(6.3, 6.5, seconds) * (1 - smoothstep(6.8, 7, seconds)),
      ),
    ),
    stride,
    effort: 1.3,
    hasTorc: true,
  };
}

/** The hat leaves with the first metre of the jump, and falls on its own. */
function hatAt(seconds: number): Point3 | null {
  const leaves = beats.leaps + 0.08;
  if (seconds < leaves || seconds > beats.has) return null;
  const from = add(onWall(run.to, fort.top - 0.3), { x: 0, y: tall * 0.86, z: 0 });
  return flight(from, lost, Math.min(1, (seconds - leaves) / 0.75), 0.22);
}

function afterTheRun(seconds: number): ExplorerPose {
  const b = beats;
  const from = onWall(run.to, fort.top - 0.3);
  const hat = hatAt(seconds);
  const away = facing(from, outside);
  if (seconds < b.lands) {
    const amount = (seconds - b.leaps) / (b.lands - b.leaps);
    return {
      ...nobody,
      ...flight(from, outside, amount, 0.5),
      turn: away,
      tipped: amount * 1.35,
      pose: between(poses.leaps, poses.lies, b.leaps + 0.2, b.lands, seconds),
      hat,
      hasTorc: true,
    };
  }
  if (seconds < b.sits) {
    // He slides a bit more, and stays there to think about it
    const slides = 0.55 * (1 - (1 - Math.min(1, (seconds - b.lands) / (b.stops - b.lands))) ** 3);
    const place = add(outside, { x: Math.sin(away) * slides, y: 0, z: Math.cos(away) * slides });
    const rises = smoothstep(b.sits - 0.6, b.sits, seconds);
    return {
      ...nobody,
      ...place,
      up: 0.1 * (1 - rises),
      turn: away,
      tipped: 1.35 * (1 - rises) + 0.12 * (1 - rises) * smoothstep(b.lands, b.stops, seconds),
      pose: between(poses.lies, poses.misses, b.sits - 0.6, b.sits, seconds),
      hat,
      hasTorc: true,
    };
  }
  const slid = add(outside, { x: Math.sin(away) * 0.55, y: 0, z: Math.cos(away) * 0.55 });
  const toHat = facing(besideTheGate, lost);
  if (seconds < b.kneels) {
    const amount = smoothstep(b.misses, b.kneels, seconds);
    return {
      ...nobody,
      ...mix(slid, besideTheGate, amount),
      turn:
        away +
        Math.atan2(Math.sin(toHat - away), Math.cos(toHat - away)) *
          smoothstep(b.sits, b.misses, seconds),
      pose: between(poses.misses, poses.kneels, b.misses, b.kneels, seconds),
      stride: amount * Math.PI * 2,
      effort: 0.5 * Math.sin(amount * Math.PI),
      hat,
      hasTorc: true,
    };
  }
  if (seconds < b.walks) {
    const pose =
      seconds < b.has
        ? between(poses.kneels, poses.reaches, b.kneels, b.reaches, seconds)
        : seconds < b.stands
          ? between(poses.reaches, poses.wears, b.has, b.stands, seconds)
          : between(poses.wears, poses.stands, b.wears, b.walks, seconds);
    const next = facing(besideTheGate, wayOut[1] ?? outside);
    return {
      ...nobody,
      ...besideTheGate,
      turn:
        toHat +
        Math.atan2(Math.sin(next - toHat), Math.cos(next - toHat)) *
          smoothstep(b.has, b.wears, seconds),
      pose,
      hat,
      hasTorc: true,
    };
  }
  const amount = Math.min(0.9999, (seconds - b.walks) / (b.gone - b.walks)) * (wayOut.length - 1);
  const index = Math.floor(amount);
  const [one, other] = [wayOut[index] ?? besideTheGate, wayOut[index + 1] ?? besideTheGate];
  const stride = (seconds - b.walks) * 5.4;
  const swing = Math.sin(stride) * 0.4;
  return {
    ...nobody,
    ...mix(one, other, amount - index),
    turn: facing(one, other),
    pose: { ...poses.stands, left: [0.12, -swing, 0.3, 0.05] },
    stride,
    effort: 0.75,
    hasTorc: true,
  };
}

/** Where he is and what he does, since somebody pressed the torc. Before that, he is thinking about it. */
export function explorerAt(seconds: number): ExplorerPose {
  if (seconds < beats.onTop) return beforeTheRun(Math.max(0, seconds));
  return seconds < beats.leaps ? onTheWall(seconds) : afterTheRun(seconds);
}
export const explorerTall = tall;

/** How much the plinth has gone down: when what was on it is not there any more. */
export const sinkAt = (seconds: number) => 0.3 * smoothstep(beats.takes, beats.sinks, seconds);
