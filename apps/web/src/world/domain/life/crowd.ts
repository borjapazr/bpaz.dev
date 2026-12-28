import type { Pose } from './pose.ts';

/** The people of `art/pieces/crowd.py`. */
export const kinds = ['young', 'bearded', 'old', 'woman', 'sporty', 'lady', 'gentleman'] as const;
export type Kind = (typeof kinds)[number];

/** What they carry, and which part of them takes it. */
export const things = {
  rucksack: 'chest',
  staff: 'forearm-right',
  'straw-hat': 'head',
  beret: 'head',
  umbrella: 'forearm-right',
  'open-umbrella': 'forearm-right',
  basket: 'forearm-left',
  cup: 'forearm-right',
  phone: 'forearm-right',
  guitar: 'chest',
  bass: 'chest',
  trumpet: 'head',
  sax: 'chest',
  sticks: 'both-forearms',
  rod: 'forearm-right',
  board: 'ground',
} as const;
export type Thing = keyof typeof things;
export const thingNames: readonly Thing[] = Object.keys(things).filter(
  (name): name is Thing => name in things,
);

export type Doing =
  | 'stands'
  | 'talks'
  | 'listens'
  | 'phones'
  | 'photographs'
  | 'sits'
  | 'studies'
  | 'toasts'
  | 'rests'
  | 'walks'
  | 'fishes'
  | 'surfs'
  | 'sings'
  | 'strums'
  | 'keys'
  | 'drums'
  | 'congas'
  | 'blows'
  | 'dances';

/** Somebody of the crowd at a moment, from the hips up and down. */
export interface Figure extends Pose {
  /** How far their feet are from where they would stand: less than nothing for who sits. */
  readonly up: number;
  readonly stride: number;
  readonly effort: number;
}

const still: Figure = {
  left: [0.12, 0.02, 0.22, 0.05],
  right: [0.12, 0.02, 0.22, 0.05],
  crouch: 0,
  lean: 0,
  yaw: 0,
  pitch: 0,
  up: 0,
  stride: 0,
  effort: 0,
};
/** On a bench: the thighs forward and the shins down. */
const sitting: Figure = { ...still, up: -0.2, legs: [1.5, 1.5, 1.5, 1.5] };

const { sin, abs, max, PI } = Math;
/** Songs of the band go at this many beats a second. */
const beat = 2.1;

type Way = (time: number, phase: number) => Figure;

/** From 0 to 1 and back, with a rest: who talks does not move their hands all the time. */
const now = (time: number, every: number, much = 0.5) =>
  max(0, sin((time / every) * PI * 2) - 1 + much * 2) / (much * 2);

const ways: Readonly<Record<Doing, Way>> = {
  stands: (time, phase) => ({
    ...still,
    left: [0.12, 0.04 + sin(time * 0.7) * 0.03, 0.24, 0.05],
    lean: sin(time * 0.9) * 0.008,
    yaw: sin(time * 0.23 + phase) * 0.6,
    pitch: sin(time * 0.31) * 0.06,
  }),
  talks: (time) => {
    const [one, other] = [now(time, 3.7), now(time + 1.3, 5.1)];
    return {
      ...still,
      left: [
        0.14 + other * 0.16,
        0.12 + other * 0.5,
        0.4 + other * (0.9 + sin(time * 5) * 0.16),
        0.2,
      ],
      right: [0.14 + one * 0.2, 0.12 + one * 0.55, 0.4 + one * (1 + sin(time * 6.1) * 0.2), 0.15],
      yaw: sin(time * 0.5) * 0.18,
      pitch: sin(time * 1.9) * 0.05,
    };
  },
  listens: (time) => ({
    ...still,
    // One arm holds the other one
    left: [0.16, 0.36, 1.5, 0.9],
    right: [0.14, 0.12, 0.3, 0.2],
    yaw: sin(time * 0.37) * 0.14,
    pitch: -0.04 + max(0, sin(time * 1.3)) * max(0, sin(time * 0.4)) * -0.12,
  }),
  phones: (time) => ({
    ...still,
    right: [0.08, 0.5, 1.28 + sin(time * 0.8) * 0.02, 0.42],
    left: [0.12, 0.06, 0.3, 0.1],
    pitch: -0.34 + now(time, 11, 0.2) * 0.34,
    yaw: -0.06,
  }),
  photographs: (time) => ({
    ...still,
    left: [0.1, 1.05, 0.86, 0.5],
    right: [0.1, 1.05, 0.86, 0.5],
    lean: -0.05,
    pitch: 0.12 + sin(time * 0.4) * 0.05,
    yaw: sin(time * 0.3) * 0.16,
  }),
  sits: (time, phase) => ({
    ...sitting,
    left: [0.14, 0.46, 0.75, 0.24],
    right: [0.14, 0.46, 0.75, 0.24],
    yaw: sin(time * 0.29 + phase) * 0.5,
    pitch: sin(time * 0.5) * 0.05,
  }),
  studies: (time) => ({
    ...sitting,
    left: [0.16, 0.5, 1.1 + sin(time * 9) * 0.02, 0.4],
    right: [0.16, 0.5, 1.1 + sin(time * 10.3) * 0.02, 0.4],
    lean: 0.12,
    pitch: -0.26 + now(time, 9, 0.22) * 0.3,
    yaw: now(time, 9, 0.22) * 0.4,
  }),
  toasts: (time) => {
    const drinks = now(time, 8.5, 0.32);
    return {
      ...sitting,
      left: [0.14, 0.5, 0.85, 0.36],
      right: [0.14 + drinks * 0.06, 0.62 + drinks * 0.24, 1.1 + drinks * 0.92, 0.34 + drinks * 0.1],
      pitch: drinks * 0.12,
      yaw: sin(time * 0.5) * 0.34 * (1 - drinks),
    };
  },
  // On the granite of the Obradoiro, with the legs that they have left and both hands behind
  rests: (time) => ({
    ...still,
    up: -0.345,
    left: [0.34, -0.72, 0.12, 0],
    right: [0.34, -0.72, 0.12, 0],
    legs: [1.5, 0.08, 1.62, 0.5 + sin(time * 0.7) * 0.05],
    lean: -0.24,
    yaw: sin(time * 0.21) * 0.3,
    pitch: 0.3 + sin(time * 0.33) * 0.06,
  }),
  walks: (time) => {
    const step = sin(time) * 0.5;
    return {
      ...still,
      left: [0.1, -step, 0.34 + max(0, -step) * 0.5, 0.04],
      right: [0.1, step, 0.34 + max(0, step) * 0.5, 0.04],
      crouch: 0.03,
      lean: 0.03,
      stride: time,
      effort: 0.62,
    };
  },
  fishes: (time) => {
    const pulls = now(time, 14, 0.12);
    return {
      ...sitting,
      left: [0.1, 0.52, 0.8, 0.5],
      right: [0.1, 0.72 + pulls * 0.3, 0.86, 0.3],
      lean: 0.06 - pulls * 0.12,
      pitch: -0.12,
    };
  },
  surfs: (time) => ({
    ...still,
    left: [1.25 + sin(time * 1.6) * 0.14, 0.2, 0.3, 0],
    right: [1.2 - sin(time * 1.6) * 0.14, 0.1, 0.35, 0],
    crouch: 0.46 + sin(time * 1.2) * 0.06,
    lean: 0.3,
    yaw: 0.7,
  }),
  // Three voices, two steps to each side and an arm in the air when it is its turn
  sings: (time, phase) => {
    const swings = sin(time * beat * PI * 0.5);
    const raises = now(time + phase * 0.6, 7.6, 0.3);
    return {
      ...still,
      left: [0.3 + raises * 1.9, 0.1 + abs(swings) * 0.12, 0.7 - raises * 0.4, 0.1],
      right: [0.16, 0.92, 1.72, 0.5],
      crouch: 0.07 + abs(sin(time * beat * PI)) * 0.09,
      lean: 0.03,
      yaw: swings * 0.26,
      pitch: 0.04 + raises * 0.16,
      stride: swings * 0.5,
      effort: 0.24,
    };
  },
  strums: (time, phase) => ({
    ...still,
    left: [0.5, 0.56 + sin(time * 0.9 + phase) * 0.05, 1.44, 0.24],
    right: [
      0.3,
      0.12 + sin(time * beat * PI * 2) * 0.07,
      1.34 + sin(time * beat * PI * 2) * 0.2,
      0.92,
    ],
    crouch: 0.06 + abs(sin(time * beat * PI)) * 0.07,
    lean: 0.06 + sin(time * beat * PI * 0.5) * 0.05,
    yaw: sin(time * 0.6 + phase) * 0.4,
    pitch: -0.12 + abs(sin(time * beat * PI)) * 0.12,
  }),
  keys: (time) => ({
    ...still,
    left: [0.16 + sin(time * 1.1) * 0.06, 0.62 + sin(time * beat * PI * 2) * 0.04, 0.92, 0.12],
    right: [0.16 - sin(time * 1.7) * 0.08, 0.62 + sin(time * beat * PI * 2 + 2) * 0.04, 0.92, 0.12],
    crouch: 0.05 + abs(sin(time * beat * PI)) * 0.05,
    lean: 0.1,
    yaw: sin(time * 0.5) * 0.35,
    pitch: -0.2 + abs(sin(time * beat * PI)) * 0.14,
  }),
  drums: (time) => ({
    ...sitting,
    up: -0.1,
    left: [0.36 + sin(time * 0.8) * 0.12, 0.66 + abs(sin(time * beat * PI)) * 0.4, 0.95, 0.3],
    right: [0.42 - sin(time * 0.6) * 0.2, 0.66 + abs(sin(time * beat * PI * 2)) * 0.34, 0.95, 0.24],
    lean: 0.05,
    yaw: sin(time * 0.7) * 0.4,
    pitch: -0.1 + abs(sin(time * beat * PI)) * 0.16,
  }),
  congas: (time) => ({
    ...still,
    left: [0.16, 0.6 + max(0, sin(time * beat * PI * 2)) * 0.3, 0.96, 0.22],
    right: [0.16, 0.6 + max(0, -sin(time * beat * PI * 2)) * 0.3, 0.96, 0.22],
    crouch: 0.08 + abs(sin(time * beat * PI)) * 0.06,
    lean: 0.1,
    yaw: sin(time * 0.8) * 0.3,
    pitch: -0.12,
  }),
  // Four bars yes and four no: they also have to breathe
  blows: (time, phase) => {
    const plays = now(time, 8 / beat, 0.75);
    return {
      ...still,
      left: [0.14, 0.86, 1.18, 0.62],
      right: [0.14, 0.92, 1.3, 0.56],
      crouch: 0.05 + abs(sin(time * beat * PI)) * 0.05,
      lean: -0.04 - plays * 0.06,
      yaw: sin(time * beat * PI * 0.5) * 0.16 + sin(phase) * 0.05,
      pitch: plays * 0.16,
    };
  },
  dances: (time, phase) => {
    const swings = sin(time * beat * PI * 0.5 + phase);
    const claps = now(time + phase, 9, 0.35);
    const hit = abs(sin(time * beat * PI)) * 0.4;
    return {
      ...still,
      left: [
        0.3 + claps * 0.1,
        0.4 + claps * 1.4 + swings * 0.24,
        1.1 - claps * 0.3,
        0.2 + claps * hit,
      ],
      right: [
        0.3 + claps * 0.1,
        0.4 + claps * 1.4 - swings * 0.24,
        1.1 - claps * 0.3,
        0.2 + claps * hit,
      ],
      crouch: 0.08 + abs(sin(time * beat * PI)) * 0.12,
      yaw: swings * 0.3,
      pitch: 0.06,
      stride: swings,
      effort: 0.3,
    };
  },
};

/** What somebody does at a moment. Each one has a phase of their own, or a hundred would nod at once. */
export const figureAt = (doing: Doing, seconds: number, phase: number): Figure =>
  ways[doing](seconds + (isInTime.has(doing) ? 0 : phase * 7.3), phase);

/** The band, and who dances to it, share the beat. */
const isInTime = new Set<Doing>([
  'sings',
  'strums',
  'keys',
  'drums',
  'congas',
  'blows',
  'dances',
  'walks',
]);
