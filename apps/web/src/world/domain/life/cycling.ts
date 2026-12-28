import { type Arm, body, type Pose } from './pose.ts';

/** How big a bike of the map is, and who rides it. */
export const bikeSize = 0.92;
export const riderSize = 1.3;

/** The parts of `art/pieces/toys.py` where somebody is held, before giving them their size. */
export const bike = {
  crank: { x: -0.08, y: 0.27 },
  /** From the axle of the crank to a pedal. */
  pedal: 0.13,
  wheels: { back: -0.49, front: 0.49, axle: 0.3 },
  basket: { x: 0.45, y: 0.605 },
} as const;
/** Where the hips are, a bit over the saddle. */
export const saddle = { x: -0.2, y: 0.7 } as const;
const grip = { x: 0.22, y: 0.79, aside: 0.25 } as const;

/** How much the back leans, and the metres that a pedal needs for a whole turn. */
const leans = 0.42;
const perTurn = 4.6;

/** Where the crank is after so many metres: they also pedal in the air, or they would fall. */
export const crankAt = (metres: number, index: number): number =>
  -(metres / perTurn) * Math.PI * 2 - index * 0.9;

const angle = (cosine: number) => Math.acos(Math.max(-1, Math.min(1, cosine)));

/**
 * Two parts, one after the other, that have to reach a point so far ahead and so far down: how much the
 * whole turns forward, how much the first one opens, and how much the joint bends.
 */
export function reach(ahead: number, down: number, first: number, second: number) {
  const away = Math.min(first + second - 0.003, Math.hypot(ahead, down));
  return {
    whole: Math.atan2(ahead, down),
    opens: angle((first ** 2 + away ** 2 - second ** 2) / (2 * first * away)),
    bends: Math.PI - angle((first ** 2 + second ** 2 - away ** 2) / (2 * first * second)),
  };
}

/** From metres of the bike to the ones of whoever is on it. */
const own = bikeSize / riderSize;

function legOn(turned: number): readonly [hip: number, knee: number] {
  const ahead = (bike.crank.x + Math.cos(turned) * bike.pedal - saddle.x) * own;
  const down = (saddle.y - bike.crank.y - Math.sin(turned) * bike.pedal - 0.012) * own;
  const { whole, opens, bends } = reach(ahead, down, body.hip - body.knee, body.knee);
  return [whole + opens, bends];
}

/** Sitting on the saddle, with a hand on each grip and each foot on its pedal. */
export function cyclingAt(crank: number): Pose {
  const high = body.shoulder.up - body.hip;
  const ahead = (grip.x - saddle.x) * own - Math.sin(leans) * high;
  const down = Math.cos(leans) * high - (grip.y - saddle.y) * own;
  const aside = grip.aside * own - body.shoulder.aside;
  const { whole, opens, bends } = reach(ahead, down, body.upperArm, body.foreArm);
  const arm: Arm = [
    Math.asin(aside / Math.hypot(ahead, down, aside)),
    whole - opens + leans,
    bends,
    0,
  ];
  // Who looks along the bike has their left hand on the side of the pedal that starts behind
  const [left, right] = [legOn(crank + Math.PI), legOn(crank)];
  return {
    left: arm,
    right: arm,
    crouch: 0,
    legs: [...left, ...right],
    lean: leans,
    yaw: 0,
    pitch: leans * 0.75,
  };
}

/** Running, with their arms bent. The stride is the one of their legs. */
export function runningAt(stride: number): Pose {
  const swing = Math.sin(stride) * 0.75;
  return {
    left: [0.18, 0.1 - swing, 1.35, 0.1],
    right: [0.18, 0.1 + swing, 1.35, 0.1],
    crouch: 0,
    lean: 0.16,
    yaw: 0,
    pitch: 0.05,
  };
}

/** Looking up and saying goodbye with one hand. They do not all use the same one. */
export function wavingAt(seconds: number, amount: number, index: number): Pose {
  const loose: Arm = [0.14, 0.04, 0.22, 0.05];
  const up: Arm = [
    2.4 * amount + 0.14,
    0.12,
    0.2,
    -0.4 * amount + Math.sin(seconds * 8 + index) * 0.34 * amount,
  ];
  const isLeft = index % 2 === 1;
  return {
    left: isLeft ? up : loose,
    right: isLeft ? loose : up,
    crouch: 0,
    lean: -0.05 * amount,
    yaw: 0,
    pitch: 0.42 * amount + 0.08,
  };
}
