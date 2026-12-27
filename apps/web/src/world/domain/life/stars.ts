import type { Brother } from './game.ts';
import { type Mark, type Part, type Pose, rehearse, type Stance } from './pose.ts';

/**
 * On clear nights they lie on the grass and point at things. Lying is the same as standing, for who
 * looks up: an arm that goes forward goes to the sky.
 */
const nape = [1.35, 0.95, 2.3, 0.35] as const;
const poses = {
  rests: {
    left: nape,
    right: nape,
    crouch: 0,
    legs: [0.02, 0.04, 0.02, 0.04],
    lean: 0,
    yaw: 0,
    pitch: 0,
  },
  /** With one knee up, as in the summer. */
  easy: {
    left: nape,
    right: [0.2, 0.05, 0.3, 0.2],
    crouch: 0,
    legs: [0.75, 1.35, 0.02, 0.04],
    lean: 0,
    yaw: 0,
    pitch: 0,
  },
  here: {
    left: nape,
    right: [0.25, 1.5, 0.05, 0],
    crouch: 0,
    legs: [0.75, 1.35, 0.02, 0.04],
    lean: 0,
    yaw: 0,
    pitch: 0.12,
  },
  there: {
    left: nape,
    right: [-0.15, 1.95, 0.05, 0],
    crouch: 0,
    legs: [0.75, 1.35, 0.02, 0.04],
    lean: 0,
    yaw: 0.25,
    pitch: 0.2,
  },
  /** He does not see it. */
  asks: {
    left: nape,
    right: nape,
    crouch: 0,
    legs: [0.02, 0.04, 0.02, 0.04],
    lean: 0,
    yaw: 0.7,
    pitch: 0,
  },
  sees: {
    left: [0.3, 1.6, 0.05, 0],
    right: nape,
    crouch: 0,
    legs: [0.02, 0.04, 0.02, 0.04],
    lean: 0,
    yaw: -0.2,
    pitch: 0.15,
  },
} as const satisfies Record<string, Pose>;

/** One next to the other, with their heads to the square. In metres from the middle of the meadow. */
const mats = { mauro: { x: -0.42, z: -0.55 }, borja: { x: 0.42, z: -0.6 } } as const;
export const nightTakes = 20;

const marksOf = (
  who: Brother,
  says: readonly (readonly [at: number, pose: keyof typeof poses])[],
): Part => ({
  marks: says.map(([at, pose]): Mark => ({
    at,
    ...mats[who],
    pose: poses[pose],
    // Their feet are to the north, where the hill with the letters is
    faces: [mats[who].x, 40],
  })),
  leaps: [],
});

const mauro = marksOf('mauro', [
  [0, 'easy'],
  [3, 'easy'],
  [4, 'here'],
  [7, 'here'],
  [8.2, 'there'],
  [11, 'there'],
  [12.2, 'easy'],
  [nightTakes, 'easy'],
]);
const borja = marksOf('borja', [
  [0, 'rests'],
  [4.6, 'rests'],
  [5.4, 'asks'],
  [8.4, 'asks'],
  [9.6, 'sees'],
  [13, 'sees'],
  [14.4, 'rests'],
  [nightTakes, 'rests'],
]);
const actors = { mauro: rehearse(mauro, borja), borja: rehearse(borja, mauro) } as const;

/** One of them at a moment of the night, from the middle of the meadow. */
export const stargazerAt = (who: Brother, seconds: number): Stance => ({
  ...actors[who](seconds),
  lies: true,
});
