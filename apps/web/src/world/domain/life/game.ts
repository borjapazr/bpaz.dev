import type { Point3 } from '../camera.ts';
import { smoothstep } from '../entrance/timeline.ts';
import { add, mix } from '../vector.ts';
import {
  footOf,
  handOf,
  type Leap,
  type Mark,
  type Part,
  type Pose,
  rehearse,
  type Stance,
} from './pose.ts';

/**
 * Two brothers with a ball on the grass, between the square and the river. Nobody has drawn a pitch:
 * the goal is two jumpers. Everything here is from the middle of the meadow, to the east and to the south.
 */
export const meadow = { x: 32.8, y: 4.6, z: -6.9, wide: 3.7, deep: 5 } as const;
/** The jumpers are its posts. */
export const goal = { z: -1.7, wide: 1.6 } as const;
export const ballRadius = 0.085;
/** How big each one is. The models are of a metre, more or less. */
export const tall = { mauro: 1.33, borja: 1.35 } as const;
export type Brother = keyof typeof tall;
type Foot = 'left' | 'right';

const calm = { yaw: 0, pitch: 0 } as const;
const loose = [0.32, 0.1, 0.75, 0.2] as const;
/** Out to the sides, for who stands on one leg. */
const balance = [0.85, 0.25, 0.5, -0.1] as const;
const poses = {
  /** Behind the ball, looking at it. */
  dribble: { left: loose, right: loose, crouch: 0.22, lean: 0.2, yaw: 0, pitch: -0.25 },
  stand: { left: [0.2, 0.05, 0.4, 0.1], right: [0.2, 0.05, 0.4, 0.1], crouch: 0, lean: 0, ...calm },
  /** Between the jumpers and whoever comes. */
  defend: {
    left: [1.05, 0.4, 0.45, -0.2],
    right: [1.05, 0.4, 0.45, -0.2],
    crouch: 0.42,
    lean: 0.18,
    ...calm,
  },
  /** A leg too far. The ball goes under him. */
  stretch: {
    left: [1.2, 0.5, 0.3, 0],
    right: [1.1, -0.4, 0.3, 0],
    crouch: 0.68,
    legs: [0.72, 0.1, -0.68, 0.12],
    lean: 0.12,
    yaw: 0.6,
    pitch: -0.4,
  },
  windUp: {
    left: [0.7, 0.7, 0.4, 0],
    right: [0.6, -0.5, 0.4, 0],
    crouch: 0.1,
    legs: [0.12, 0.2, -0.65, 0.9],
    lean: 0.14,
    yaw: 0,
    pitch: -0.3,
  },
  strike: {
    left: [0.6, -0.5, 0.3, 0],
    right: [0.7, 0.75, 0.4, 0],
    crouch: 0.06,
    legs: [-0.08, 0.1, 0.8, 0.12],
    lean: -0.08,
    ...calm,
  },
  /** A plane, with all its engines. */
  plane: {
    left: [1.48, 0, 0.05, 0],
    right: [1.48, 0, 0.05, 0],
    crouch: 0.12,
    lean: 0.32,
    yaw: 0,
    pitch: 0.15,
  },
  cheer: {
    left: [0.45, 2.75, 0.2, 0],
    right: [0.45, 2.75, 0.2, 0],
    crouch: 0.05,
    lean: -0.08,
    yaw: 0,
    pitch: 0.2,
  },
  /** Both hands on the head. */
  dismay: {
    left: [1.35, 0.95, 2.3, 0.35],
    right: [1.35, 0.95, 2.3, 0.35],
    crouch: 0.08,
    lean: 0.02,
    yaw: 0,
    pitch: 0.1,
  },
  pickUp: {
    left: [0.12, 1.1, 0.15, 0.25],
    right: [0.12, 1.1, 0.15, 0.25],
    crouch: 0.9,
    lean: 0.72,
    yaw: 0,
    pitch: -0.2,
  },
  hold: {
    left: [0.16, 0.55, 1.05, 0.5],
    right: [0.16, 0.55, 1.05, 0.5],
    crouch: 0.05,
    lean: 0.03,
    ...calm,
  },
  /** On one leg, with the ball on the other foot. */
  juggleRight: {
    left: balance,
    right: balance,
    crouch: 0.05,
    legs: [0.08, 0.14, 0.86, 0.5],
    lean: 0.1,
    yaw: 0,
    pitch: -0.35,
  },
  juggleLeft: {
    left: balance,
    right: balance,
    crouch: 0.05,
    legs: [0.86, 0.5, 0.08, 0.14],
    lean: 0.1,
    yaw: 0,
    pitch: -0.35,
  },
  juggle: {
    left: balance,
    right: balance,
    crouch: 0.1,
    legs: [0.1, 0.2, 0.1, 0.2],
    lean: 0.08,
    yaw: 0,
    pitch: -0.1,
  },
  looksUp: {
    left: balance,
    right: balance,
    crouch: 0.22,
    lean: -0.1,
    yaw: 0,
    pitch: 0.55,
  },
  header: {
    left: [0.9, -0.3, 0.6, 0],
    right: [0.9, -0.3, 0.6, 0],
    crouch: 0,
    lean: 0.22,
    yaw: 0,
    pitch: 0.1,
  },
  /** Here, here, here. */
  calls: {
    left: [0.25, 0.1, 0.5, 0.1],
    right: [0.35, 2.75, 0.25, 0],
    crouch: 0.06,
    lean: 0,
    yaw: 0,
    pitch: 0.1,
  },
  /** With his hands on his knees, because he cannot take any more. */
  laughs: {
    left: [0.12, 0.72, 0.25, 0],
    right: [0.12, 0.72, 0.25, 0],
    crouch: 0.42,
    lean: 0.62,
    yaw: 0,
    pitch: 0.35,
  },
} as const satisfies Record<string, Pose>;

type PoseName = keyof typeof poses;
const toGoal = [0, goal.z - 1] as const;

const mark = (
  at: number,
  x: number,
  z: number,
  pose: PoseName,
  faces: Mark['faces'] = 'other',
): Mark => ({ at, x, z, pose: poses[pose], faces });

/** Seconds of a round: Mauro scores, Borja shows what he can do, and Mauro cannot. */
export const roundTakes = 18;

/** When the ball leaves somebody, and what it leaves from. */
const nutmeg = { at: 2.95, under: 3.3, reached: 4.3 } as const;
const shot = { at: 4.3, stops: 5.5 } as const;
const fetched = { at: 7.35, held: 7.6, dropped: 9.1 } as const;
const juggled: Readonly<Record<Brother, readonly (readonly [at: number, foot: Foot])[]>> = {
  borja: [
    [9.5, 'right'],
    [10.1, 'left'],
    [10.7, 'right'],
    [11.3, 'left'],
    [11.9, 'right'],
  ],
  mauro: [
    [13.55, 'right'],
    [14.2, 'left'],
    [14.75, 'right'],
  ],
};
const headed = 12.7;
const lost = { lands: 15.3, again: 15.65, stops: 16.15 } as const;

/** One foot and then the other, without moving from a place. */
const juggling = (who: Brother, x: number, z: number): Mark[] =>
  juggled[who].flatMap(([at, foot]) => [
    mark(at, x, z, foot === 'right' ? 'juggleRight' : 'juggleLeft'),
    mark(at + 0.3, x, z, 'juggle'),
  ]);

const mauro: Part & { readonly leaps: readonly Leap[] } = {
  marks: [
    mark(0, 0.2, 1.7, 'dribble', toGoal),
    mark(0.9, -0.5, 1.25, 'dribble', 'way'),
    mark(1.9, 0.62, 0.8, 'dribble', 'way'),
    mark(2.6, 0.2, 0.5, 'dribble', toGoal),
    mark(nutmeg.at, 0.08, 0.36, 'strike', toGoal),
    // Round his brother, to meet the ball on the other side
    mark(3.4, 0.6, 0.05, 'dribble', 'way'),
    mark(3.8, 0.78, -0.5, 'dribble', 'way'),
    mark(4.1, 0.38, -0.86, 'windUp', [0.02, -1.3]),
    mark(shot.at, 0.14, -0.94, 'strike', [0.1, -2]),
    mark(4.6, 0.12, -1.0, 'stand', toGoal),
    mark(5, 0.5, -0.95, 'plane', 'way'),
    mark(5.8, 1.45, -0.1, 'plane', 'way'),
    mark(6.6, 0.95, 1.2, 'plane', 'way'),
    mark(7.4, -0.55, 1.35, 'plane', 'way'),
    mark(8.1, -0.2, 1.55, 'cheer'),
    mark(8.7, 0.05, 1.5, 'cheer'),
    mark(9.3, 0.1, 1.45, 'stand'),
    mark(10.6, 0.1, 1.45, 'stand'),
    mark(11.1, 0.1, 1.45, 'calls'),
    mark(12.7, 0.1, 1.45, 'calls'),
    mark(13.25, 0.1, 1.45, 'juggle'),
    ...juggling('mauro', 0.1, 1.45),
    mark(15.15, 0.14, 1.36, 'dismay', [0.95, 0.75]),
    // Round it, to bring it back
    mark(15.75, 0.72, 0.4, 'dribble', 'way'),
    mark(lost.stops, 1.2, 0.18, 'dribble', [1.24, 0.6]),
    mark(16.6, 1.2, 0.6, 'dribble', 'way'),
    mark(17.1, 0.92, 1.3, 'dribble', 'way'),
    mark(17.55, 0.42, 1.74, 'dribble', 'way'),
    mark(roundTakes, 0.2, 1.7, 'dribble', toGoal),
  ],
  leaps: [
    { at: 8.15, lasts: 0.45, high: 0.22 },
    { at: 8.6, lasts: 0.4, high: 0.14 },
    { at: 11.6, lasts: 0.35, high: 0.1 },
    { at: 12, lasts: 0.35, high: 0.1 },
  ],
};

const borja: Part = {
  marks: [
    mark(0, 0, -0.5, 'defend'),
    mark(1.1, -0.3, -0.42, 'defend'),
    mark(2, 0.35, -0.45, 'defend'),
    // He goes for it with one leg, and that was the plan of his brother
    mark(2.6, 0.12, -0.42, 'defend', [-2, 0.4]),
    mark(3.05, 0.02, -0.42, 'stretch', [-2, -0.42]),
    mark(3.7, 0.02, -0.42, 'stretch', [-2, -0.42]),
    mark(4.3, -0.3, -0.5, 'stand', toGoal),
    mark(4.9, -0.4, -0.55, 'dismay', toGoal),
    mark(6.1, -0.4, -0.55, 'dismay', toGoal),
    mark(6.6, -0.15, -1, 'stand', 'way'),
    mark(7.15, 0.18, -1.82, 'stand', [0.3, -3]),
    mark(fetched.at, 0.2, -1.86, 'pickUp', [0.3, -3]),
    mark(fetched.held, 0.2, -1.86, 'pickUp', [0.3, -3]),
    mark(7.95, 0.15, -1.75, 'hold', [0.2, 2]),
    mark(8.8, 0, -0.75, 'hold'),
    mark(fetched.dropped, 0, -0.7, 'hold'),
    ...juggling('borja', 0, -0.7),
    mark(12.4, 0, -0.7, 'looksUp'),
    mark(headed, 0, -0.66, 'header'),
    mark(13.1, 0, -0.6, 'stand'),
    mark(14.7, 0, -0.6, 'stand'),
    mark(15.2, 0, -0.6, 'laughs'),
    mark(16.5, 0, -0.6, 'laughs'),
    mark(17.1, 0, -0.55, 'stand'),
    mark(roundTakes, 0, -0.5, 'defend'),
  ],
  leaps: [{ at: headed - 0.22, lasts: 0.44, high: 0.12 }],
};

const actors: Readonly<Record<Brother, (seconds: number) => Stance>> = {
  mauro: rehearse(mauro, borja),
  borja: rehearse(borja, mauro),
};

/** One of them at a moment of the round, from the middle of the meadow. */
export const playerAt = (who: Brother, seconds: number): Stance => actors[who](seconds);

const inHands = (seconds: number): Point3 => {
  const stance = playerAt('borja', seconds);
  return mix(handOf(stance, 'left', tall.borja), handOf(stance, 'right', tall.borja), 0.5);
};

/** On the grass, a step ahead: pushed with each foot, and caught up with. */
function atFeet(seconds: number): Point3 {
  const { x, z, turn, stride, effort } = playerAt('mauro', seconds);
  const ahead = 0.24 + 0.1 * effort * Math.sin(stride) ** 2;
  return { x: x + Math.sin(turn) * ahead, y: ballRadius, z: z + Math.cos(turn) * ahead };
}

/** On top of a foot. */
function onFoot(who: Brother, seconds: number, foot: Foot): Point3 {
  return add(footOf(playerAt(who, seconds), foot, tall[who]), { x: 0, y: ballRadius, z: 0 });
}

/** In front of the forehead of Borja, in the air. */
function atHead(seconds: number): Point3 {
  const { x, z, up, turn } = playerAt('borja', seconds);
  const [ahead, high] = [0.25, 0.86 * tall.borja + up];
  return { x: x + Math.sin(turn) * ahead, y: high, z: z + Math.cos(turn) * ahead };
}

const gravity = 7.2;
/** Through the air from one point to another in so many seconds. */
function thrown(from: Point3, to: Point3, lasts: number, seconds: number): Point3 {
  const flat = mix(from, to, seconds / lasts);
  return { ...flat, y: flat.y + (gravity / 2) * seconds * (lasts - seconds) };
}

/** Along the grass, slower and slower. */
const rolled = (from: Point3, to: Point3, part: number): Point3 =>
  mix(from, to, 1 - (1 - part) ** 1.8);

/** Beyond the nutmeg, where Mauro meets it. */
const beyond: Point3 = { x: 0.03, y: ballRadius, z: -1.3 };
const inside: Point3 = { x: 0.26, y: ballRadius, z: -2.2 };
const lands: Point3 = { x: 0.92, y: ballRadius, z: 0.82 };
const again: Point3 = { x: 1.12, y: ballRadius, z: 0.6 };
const waits: Point3 = { x: 1.24, y: ballRadius, z: 0.46 };

/** A piece of its way: until when, and where it is at each second of it. */
type Stretch = readonly [until: number, at: (seconds: number) => Point3];

/** From one foot to the next one, and from the last one to where it goes. */
function kept(who: Brother, then: readonly [until: number, to: Point3]): Stretch[] {
  const touches = juggled[who];
  return touches.map(([at, foot], index): Stretch => {
    const next = touches[index + 1];
    const from = onFoot(who, at, foot);
    const [until, to] = next ? [next[0], onFoot(who, next[0], next[1])] : then;
    return [until, (seconds) => thrown(from, to, until - at, seconds - at)];
  });
}

const firstOf = (who: Brother) => juggled[who][0] ?? ([0, 'right'] as const);
const [borjaStarts, borjaFoot] = firstOf('borja');
const [mauroStarts, mauroFoot] = firstOf('mauro');
const [pushed, caught] = [atFeet(nutmeg.at), inHands(fetched.held)];
const [falls, head] = [inHands(fetched.dropped), atHead(headed)];

const way: readonly Stretch[] = [
  [nutmeg.at, atFeet],
  [shot.at, (seconds) => rolled(pushed, beyond, (seconds - nutmeg.at) / (shot.at - nutmeg.at))],
  [shot.stops, (seconds) => rolled(beyond, inside, (seconds - shot.at) / (shot.stops - shot.at))],
  [fetched.at, () => inside],
  [fetched.held, (seconds) => mix(inside, caught, smoothstep(fetched.at, fetched.held, seconds))],
  [fetched.dropped, inHands],
  [
    borjaStarts,
    (seconds) => {
      const part = (seconds - fetched.dropped) / (borjaStarts - fetched.dropped);
      const to = onFoot('borja', borjaStarts, borjaFoot);
      return { ...mix(falls, to, part), y: falls.y + (to.y - falls.y) * part ** 2 };
    },
  ],
  ...kept('borja', [headed, head]),
  [
    mauroStarts,
    (seconds) =>
      thrown(head, onFoot('mauro', mauroStarts, mauroFoot), mauroStarts - headed, seconds - headed),
  ],
  // This one does not go where he wanted
  ...kept('mauro', [lost.lands, lands]),
  [lost.again, (seconds) => thrown(lands, again, lost.again - lost.lands, seconds - lost.lands)],
  [
    lost.stops,
    (seconds) => rolled(again, waits, (seconds - lost.again) / (lost.stops - lost.again)),
  ],
  [
    roundTakes,
    (seconds) => mix(waits, atFeet(seconds), smoothstep(lost.stops, lost.stops + 0.3, seconds)),
  ],
];

/** The ball at a moment of the round. */
export function ballAt(seconds: number): Point3 {
  const stretch = way.find(([until]) => seconds < until);
  return stretch ? stretch[1](seconds) : atFeet(seconds);
}

/** Every time that it sounds, and how loud: a foot, a forehead or the grass. */
export const knocks: readonly (readonly [at: number, strength: number])[] = [
  ...[0.35, 0.9, 1.45, 1.95, 2.5].map((at) => [at, 0.3] as const),
  [nutmeg.at, 0.55],
  [shot.at, 1],
  ...juggled.borja.map(([at]) => [at, 0.6] as const),
  [headed, 0.7],
  ...juggled.mauro.map(([at]) => [at, 0.6] as const),
  [lost.lands, 0.5],
  [lost.again, 0.3],
  ...[16.6, 17.1, 17.6].map((at) => [at, 0.3] as const),
];

/** When the ball is in the air, or was last touched, by whom. The tests ask. */
export const touches = {
  nutmeg,
  shot,
  juggled,
} as const;
