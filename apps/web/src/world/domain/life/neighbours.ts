import type { Point3 } from '../camera.ts';

/** Who has something to do. The still ones are where `art/pieces/neighbours.py` left them. */

/** On his piece of Mars, next to the antenna. */
export const marsPlace = { x: 78.95, y: 13.78, z: 48.05, turn: -0.75 } as const;
export const marsTall = 1.3;

/** The wheel of the mill, on the Tambre. The river goes to the west, and takes its paddles with it. */
export const wheel = { x: 52.2, y: 5, z: 9.3, turnsPerSecond: -0.11 } as const;

/** The middle of the Sil between its canyons, as it comes down to the west. */
const sil: readonly (readonly [x: number, y: number, z: number])[] = [
  [77.71, 6.61, 35.32],
  [75.72, 6.25, 35.46],
  [73.72, 5.92, 35.57],
  [71.73, 5.62, 35.67],
  [69.73, 5.34, 35.74],
  [67.73, 5.09, 35.78],
  [65.74, 4.87, 35.75],
  [63.74, 4.68, 35.62],
  [61.76, 4.51, 35.39],
  [59.79, 4.37, 35.03],
];
/** Seconds to go down, or up. It goes round slowly at each end, as somebody has to take the picture. */
const crossing = 70;
const turns = 7;

export interface Sailing extends Point3 {
  readonly turn: number;
}

/** Where the boat of the Sil is. It goes up and down all day. */
export function silAt(seconds: number): Sailing {
  const lap = crossing * 2;
  const time = ((seconds % lap) + lap) % lap;
  const isComingBack = time >= crossing;
  const along = (isComingBack ? lap - time : time) / crossing;
  // It leaves and arrives softly
  const amount = (1 - Math.cos(along * Math.PI)) / 2;
  const far = amount * (sil.length - 1);
  const index = Math.min(sil.length - 2, Math.floor(far));
  const [one, other] = [sil[index], sil[index + 1]];
  if (!one || !other) return { x: 0, y: 0, z: 0, turn: 0 };
  const part = far - index;
  const mix = (axis: 0 | 1 | 2) => one[axis] + (other[axis] - one[axis]) * part;
  const down = Math.atan2(-(other[2] - one[2]), other[0] - one[0]);
  /** Half a turn in the first and the last seconds of each way. */
  const since = isComingBack ? time - crossing : time;
  const round = Math.min(1, since / turns);
  const eased = round * round * (3 - 2 * round);
  const turn = isComingBack ? down + Math.PI * eased : down - Math.PI * (1 - eased);
  return { x: mix(0), y: mix(1), z: mix(2), turn };
}

/** Who waits for a wave in the bay of the Orzán: where, and in which moment of it they are. */
const surfers = [
  { x: 26.4, z: -78.6, moment: 0 },
  { x: 22.6, z: -75.4, moment: 2.4 },
  { x: 28.8, z: -83.2, moment: 4.1 },
] as const;
export const surferCount = surfers.length;

export interface Riding extends Sailing {
  readonly roll: number;
  readonly pitch: number;
}

/** They come with the wave to the beach, turn and go back for another one. */
export function surferAt(index: number, seconds: number): Riding {
  const { x, z, moment } = surfers[index] ?? surfers[0];
  const time = seconds * 0.55 + moment;
  const ride = Math.sin(time);
  return {
    x: x + ride * 2.6,
    y: 0.05 + Math.sin(seconds * 1.4 + moment) * 0.07 + Math.max(0, ride) * 0.05,
    z: z + Math.cos(time) * 1.1,
    // Towards where it goes: the nose first
    turn: Math.atan2(Math.sin(time) * 1.1, Math.cos(time) * 2.6),
    roll: Math.sin(seconds * 1.3 + moment) * 0.1,
    pitch: Math.sin(seconds * 1.1 + moment) * 0.07,
  };
}

/** The pitch of Riazor, and how it is turned. */
export const pitch = { x: 24.9, y: 2.37, z: -60.5, turn: 0.12, long: 2.6, wide: 1.65 } as const;
export const teamSize = 9;

/** From the middle of the pitch. */
export interface OnThePitch {
  readonly x: number;
  readonly z: number;
}

export const ballOnPitch = (seconds: number): OnThePitch & { readonly up: number } => ({
  x: Math.sin(seconds * 0.41) * 2.1 + Math.sin(seconds * 0.93) * 0.4,
  z: Math.sin(seconds * 0.57 + 1) * 1.2,
  up: Math.abs(Math.sin(seconds * 2.3)) * 0.16,
});

const within = (value: number, most: number) => Math.min(most, Math.max(-most, value));

/** Everybody goes a bit towards the ball, and the goalkeepers almost nothing. */
export function playerOnPitch(index: number, seconds: number): OnThePitch & { turn: number } {
  const side = index < teamSize ? -1 : 1;
  const own = index % teamSize;
  const isKeeper = own === teamSize - 1;
  const ball = ballOnPitch(seconds);
  const [homeX, homeZ] = isKeeper
    ? [side * 2.45, 0]
    : [side * (0.35 + (own % 3) * 0.72), (Math.floor(own / 3) - 1) * 1.05];
  const pull = isKeeper ? 0.12 : 0.42;
  const x = within(
    homeX + (ball.x - homeX) * pull * 0.62 + Math.sin(seconds * 1.3 + index * 2.1) * 0.12,
    pitch.long,
  );
  const z = within(
    homeZ + (ball.z - homeZ) * pull + Math.cos(seconds * 1.1 + index * 1.7) * 0.12,
    pitch.wide,
  );
  return { x, z, turn: Math.atan2(ball.x - x, ball.z - z) };
}
