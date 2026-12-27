import type { Point3 } from '../camera.ts';
import { smoothstep } from '../entrance/timeline.ts';
import { add, mix } from '../vector.ts';
import { handOf, type Mark, type Part, type Pose, rehearse, type Stance } from './pose.ts';

/** The middle of the back line of the court, as `art/lib/frades/court.py` builds it. */
export const court = { x: 37.65, y: 4.645, z: -15.5, wide: 4.7, deep: 4.2 } as const;
/** The ring, from that point. */
export const hoop: Point3 = { x: 0, y: 2.05, z: 0.69 };
export const ballRadius = 0.085;
/** How big each one is. The models are of a metre, more or less. */
export const tall = { mauro: 1.33, borja: 1.35 } as const;
export type Brother = keyof typeof tall;

const calm = { yaw: 0, pitch: 0 } as const;
const poses = {
  dribble: {
    left: [0.55, 0.35, 0.8, 0.3],
    right: [0.22, 0.32, 1.05, 0.05],
    crouch: 0.34,
    lean: 0.26,
    ...calm,
  },
  defend: {
    left: [1.15, 0.5, 0.45, -0.2],
    right: [1.15, 0.5, 0.45, -0.2],
    crouch: 0.46,
    lean: 0.2,
    ...calm,
  },
  hold: {
    left: [0.2, 0.5, 1.75, 0.5],
    right: [0.2, 0.5, 1.75, 0.5],
    crouch: 0.42,
    lean: 0.12,
    ...calm,
  },
  aim: {
    left: [0.3, 2.35, 0.85, 0.42],
    right: [0.3, 2.35, 0.85, 0.42],
    crouch: 0.1,
    lean: -0.05,
    yaw: 0,
    pitch: 0.35,
  },
  release: {
    left: [0.25, 2.5, 0.35, 0.2],
    right: [0.12, 2.8, 0.12, 0.05],
    crouch: 0.02,
    lean: 0.04,
    yaw: 0,
    pitch: 0.4,
  },
  watch: {
    left: [0.15, 0.1, 0.25, 0.05],
    right: [0.15, 0.1, 0.25, 0.05],
    crouch: 0.06,
    lean: 0,
    yaw: 0,
    pitch: 0.3,
  },
  cheer: {
    left: [2.55, 0.15, 0.3, -0.15],
    right: [2.55, 0.15, 0.3, -0.15],
    crouch: 0.05,
    lean: -0.08,
    yaw: 0,
    pitch: 0.2,
  },
  /** Both hands on the head. */
  dismay: {
    left: [1.35, 0.95, 2.3, 0.35],
    right: [1.35, 0.95, 2.3, 0.35],
    crouch: 0.1,
    lean: 0.05,
    yaw: 0,
    pitch: 0.3,
  },
  /** That was a foul. */
  protest: {
    left: [0.75, 0.55, 0.95, -0.5],
    right: [0.75, 0.55, 0.95, -0.5],
    crouch: 0.08,
    lean: 0.1,
    ...calm,
  },
  pickUp: {
    left: [0.15, 1.15, 0.2, 0.25],
    right: [0.15, 1.15, 0.2, 0.25],
    crouch: 0.85,
    lean: 0.6,
    ...calm,
  },
  block: {
    left: [0.7, 0.4, 0.5, 0],
    right: [0.2, 2.9, 0.1, 0],
    crouch: 0,
    lean: 0.1,
    yaw: 0,
    pitch: 0.35,
  },
} as const satisfies Record<string, Pose>;

type PoseName = keyof typeof poses;
const toHoop = [hoop.x, hoop.z] as const;

const mark = (
  at: number,
  x: number,
  z: number,
  pose: PoseName,
  faces: Mark['faces'] = 'other',
): Mark => ({ at, x, z, pose: poses[pose], faces });

/** Seconds of a round: Mauro scores, Borja tries, and Mauro does not let him. */
export const roundTakes = 17;

const mauro: Part = {
  marks: [
    mark(0, 0.3, 3.5, 'dribble', toHoop),
    mark(1.2, 0.95, 3.3, 'dribble', toHoop),
    mark(2.4, -0.55, 3.35, 'dribble', toHoop),
    mark(3.1, -0.25, 3.4, 'dribble', toHoop),
    mark(3.8, 1, 2.75, 'dribble', 'way'),
    mark(4.45, 1.12, 1.95, 'hold', toHoop),
    mark(4.8, 1.08, 1.85, 'hold', toHoop),
    mark(5.02, 1.06, 1.82, 'aim', toHoop),
    mark(5.2, 1.06, 1.82, 'release', toHoop),
    mark(5.75, 1.06, 1.82, 'watch', toHoop),
    mark(6.3, 1.5, 2.3, 'cheer'),
    mark(7.3, 1.35, 3.1, 'cheer', [0, 6]),
    mark(8.3, 0.1, 2.35, 'defend'),
    mark(9.4, 0.5, 2.3, 'defend'),
    mark(10.4, -0.5, 2.2, 'defend'),
    mark(11.2, -0.8, 1.85, 'defend'),
    mark(11.95, -0.75, 1.72, 'defend'),
    mark(12.3, -0.8, 1.78, 'block'),
    mark(12.5, -0.82, 1.8, 'block'),
    mark(12.95, -0.7, 1.85, 'watch', 'way'),
    mark(13.9, 1.4, 2.8, 'hold', 'way'),
    mark(14.4, 1.45, 3.05, 'hold'),
    mark(15.2, 1.2, 3.4, 'dribble'),
    mark(16.2, 0.6, 3.55, 'dribble', toHoop),
    mark(roundTakes, 0.3, 3.5, 'dribble', toHoop),
  ],
  leaps: [
    { at: 4.85, lasts: 0.8, high: 0.34 },
    { at: 6.35, lasts: 0.45, high: 0.2 },
    { at: 6.95, lasts: 0.45, high: 0.2 },
    { at: 12.05, lasts: 0.85, high: 0.42 },
  ],
};

const borja: Part = {
  marks: [
    mark(0, 0.2, 2.35, 'defend'),
    mark(1.2, 0.7, 2.25, 'defend'),
    mark(2.4, -0.4, 2.3, 'defend'),
    // He falls for it, and goes to the wrong side
    mark(3.1, -0.6, 2.4, 'defend'),
    mark(3.8, 0.1, 2.15, 'defend'),
    mark(4.7, 0.5, 1.6, 'defend'),
    mark(5.1, 0.55, 1.45, 'block'),
    mark(5.6, 0.5, 1.4, 'watch', toHoop),
    mark(6.2, 0.2, 1.35, 'dismay', toHoop),
    mark(6.95, 0.1, 1.3, 'pickUp', toHoop),
    mark(7.35, 0.05, 1.4, 'hold', 'way'),
    mark(8.3, -0.5, 3.45, 'dribble', 'way'),
    mark(9.4, 0.65, 3.4, 'dribble', toHoop),
    mark(10.4, -0.85, 3.25, 'dribble', toHoop),
    mark(11.2, -1.3, 2.75, 'dribble', 'way'),
    mark(11.55, -1.35, 2.6, 'hold', toHoop),
    mark(11.95, -1.35, 2.6, 'hold', toHoop),
    mark(12.2, -1.35, 2.6, 'aim', toHoop),
    mark(12.38, -1.35, 2.6, 'release', toHoop),
    mark(12.9, -1.35, 2.6, 'dismay', toHoop),
    mark(13.6, -1.2, 2.5, 'protest'),
    mark(15, -0.7, 2.45, 'protest'),
    mark(15.9, 0, 2.4, 'watch'),
    mark(roundTakes, 0.2, 2.35, 'defend'),
  ],
  leaps: [
    { at: 4.98, lasts: 0.6, high: 0.18 },
    { at: 12.05, lasts: 0.7, high: 0.26 },
  ],
};

const actors: Readonly<Record<Brother, (seconds: number) => Stance>> = {
  mauro: rehearse(mauro, borja),
  borja: rehearse(borja, mauro),
};

/** Times that the ball touches the ground, each second. A whole number of them in a round. */
const beats = 32 / roundTakes;
const beat = (seconds: number) => Math.abs(Math.cos(seconds * beats * Math.PI));
/** When each one has the ball on the ground and when in their hands. */
const dribbles: readonly (readonly [from: number, to: number, who: Brother])[] = [
  [0, 4.3, 'mauro'],
  [7.5, 11.4, 'borja'],
  [14.6, roundTakes, 'mauro'],
];
const isDribbling = (who: Brother, seconds: number) =>
  dribbles.some(([from, to, owner]) => owner === who && seconds >= from && seconds < to);

/** One of them at a moment of the round, from the middle of the back line. */
export function playerAt(who: Brother, seconds: number): Stance {
  const stance = actors[who](seconds);
  if (!isDribbling(who, seconds)) return stance;
  // The hand goes down with the ball and waits for it up there
  const [away, forward, bend, inwards] = stance.pose.right;
  const push = (1 - beat(seconds)) * 0.5;
  return {
    ...stance,
    pose: { ...stance.pose, right: [away, forward, bend - push, inwards] },
  };
}

const palm = (who: Brother, seconds: number, side: 'left' | 'right' = 'right') =>
  handOf(playerAt(who, seconds), side, tall[who]);

/** In front of a hand, and not inside it. */
function atHand(who: Brother, seconds: number): Point3 {
  const { turn } = playerAt(who, seconds);
  return add(palm(who, seconds), { x: Math.sin(turn) * 0.07, y: 0, z: Math.cos(turn) * 0.07 });
}
const inHands = (who: Brother, seconds: number): Point3 =>
  mix(palm(who, seconds, 'left'), palm(who, seconds), 0.5);

function onTheGround(who: Brother, seconds: number): Point3 {
  const hand = atHand(who, seconds);
  // The hand goes up and down: the ball only has to reach its highest place
  const top = 0.62 * (tall[who] / 1.35) - ballRadius;
  return { ...hand, y: ballRadius + (top - ballRadius) * beat(seconds) ** 0.85 };
}

const gravity = 7.2;
/** Through the air from one point to another in so many seconds. */
function thrown(from: Point3, to: Point3, lasts: number, seconds: number): Point3 {
  const flat = mix(from, to, seconds / lasts);
  return { ...flat, y: flat.y + (gravity / 2) * seconds * (lasts - seconds) };
}

const moments = {
  shot: 5.2,
  scores: 6.05,
  lands: 6.42,
  caught: 6.95,
  try: 12.38,
  blocked: 12.52,
  falls: 12.95,
  bounces: 13.45,
  rescued: 13.95,
} as const;

const net: Point3 = { ...hoop, y: hoop.y + 0.05 };
const under: Point3 = { x: 0.03, y: ballRadius, z: 0.78 };
const away: Point3 = { x: 0.45, y: ballRadius, z: 3.0 };
const farther: Point3 = { x: 1.15, y: ballRadius, z: 3.05 };

/** The ball at a moment of the round. */
export function ballAt(seconds: number): Point3 {
  const m = moments;
  for (const [from, to, who] of dribbles) {
    if (seconds < from || seconds >= to) continue;
    const isTaken = from > 0 && seconds < from + 0.25;
    const ball = onTheGround(who, seconds);
    return isTaken
      ? mix(inHands(who, seconds), ball, smoothstep(from, from + 0.25, seconds))
      : ball;
  }
  if (seconds < m.shot) {
    return mix(
      onTheGround('mauro', seconds),
      inHands('mauro', seconds),
      smoothstep(4.3, 4.5, seconds),
    );
  }
  if (seconds < m.scores)
    return thrown(inHands('mauro', m.shot), net, m.scores - m.shot, seconds - m.shot);
  if (seconds < m.lands) {
    const falls = (seconds - m.scores) / (m.lands - m.scores);
    return { ...mix(net, under, falls), y: net.y + (under.y - net.y) * falls ** 1.4 };
  }
  if (seconds < m.caught)
    return thrown(under, inHands('borja', m.caught), m.caught - m.lands, seconds - m.lands);
  if (seconds < 11.4) return inHands('borja', seconds);
  if (seconds < m.try) {
    return mix(
      onTheGround('borja', seconds),
      inHands('borja', seconds),
      smoothstep(11.4, 11.6, seconds),
    );
  }
  const hand = palm('mauro', m.blocked);
  if (seconds < m.blocked)
    return thrown(inHands('borja', m.try), hand, m.blocked - m.try, seconds - m.try);
  if (seconds < m.falls) return thrown(hand, away, m.falls - m.blocked, seconds - m.blocked);
  if (seconds < m.bounces) return thrown(away, farther, m.bounces - m.falls, seconds - m.falls);
  if (seconds < m.rescued) {
    return thrown(farther, inHands('mauro', m.rescued), m.rescued - m.bounces, seconds - m.bounces);
  }
  return inHands('mauro', seconds);
}
