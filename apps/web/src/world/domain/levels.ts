/** Room round the screen, in parts of how far something is: what is about to come in is already there. */
const margin = 0.04;
/** Dots from one side to the other. With fewer than this nobody can tell a tree with all its leaves from a round one. */
const enoughToCount = 30;
/** And with less than this of a dot, a post or a blade of grass is not there. */
const nothing = 0.45;

/** From where a drawing is made, in the numbers that are needed thousands of times. */
export interface Sight {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Where the camera looks, and what is up and to the right for it. One after another, as x, y and z. */
  readonly ahead: readonly [number, number, number];
  readonly right: readonly [number, number, number];
  readonly up: readonly [number, number, number];
  /** From the middle of the screen to each side, at a distance of one: left, right, down and up. */
  readonly sides: readonly [number, number, number, number];
  /** How many dots a metre takes at a distance of one metre. */
  readonly dots: number;
}

/** The same picture, for the eye: until the camera goes farther than this from where it was, nothing is sorted again. */
const step = { metres: 0.004, turn: 0.0016, lens: 0.0001 } as const;

const isNear = (some: readonly number[], others: readonly number[], room: number): boolean =>
  some.every((one, index) => Math.abs(one - (others[index] ?? 0)) < room);

export function isAlmostTheSame(one: Sight, other: Sight): boolean {
  const away = Math.hypot(one.x - other.x, one.y - other.y, one.z - other.z);
  return (
    // From up high a metre is less than a dot
    away < step.metres * Math.max(1, one.y) &&
    isNear(one.ahead, other.ahead, step.turn) &&
    isNear(one.up, other.up, step.turn) &&
    isNear(one.sides, other.sides, step.lens) &&
    one.dots === other.dots
  );
}

export type Level = 'near' | 'far' | 'none';

/** Something round, and how thin its thinnest side is. */
export interface Seen {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly radius: number;
}

/** How far it is, or less than zero if it is out of the screen. It is asked for thousands of things at each picture. */
export function awayFrom(sight: Sight, x: number, y: number, z: number, radius: number): number {
  const { ahead: forwards, right, up, sides } = sight;
  const dx = x - sight.x;
  const dy = y - sight.y;
  const dz = z - sight.z;
  const ahead = dx * forwards[0] + dy * forwards[1] + dz * forwards[2];
  if (ahead < -radius) return -1;
  // A ball touches a side of the screen before its middle does, and more the wider the lens is
  const room = radius * 1.35 + Math.max(0, ahead) * margin;
  const across = dx * right[0] + dy * right[1] + dz * right[2];
  if (across < sides[0] * ahead - room || across > sides[1] * ahead + room) return -1;
  const high = dx * up[0] + dy * up[1] + dz * up[2];
  if (high < sides[2] * ahead - room || high > sides[3] * ahead + room) return -1;
  return Math.max(0.01, Math.sqrt(dx * dx + dy * dy + dz * dz));
}

/** From how far on something is drawn with few faces, and from how far on it is not drawn. In metres. */
export const reachOf = (dots: number, radius: number, thin: number) => ({
  far: (radius * 2 * dots) / enoughToCount,
  none: (thin * dots) / nothing,
});

/** With how much detail something has to be drawn from here. */
export function levelOf(sight: Sight, { x, y, z, radius }: Seen, thin: number): Level {
  const away = awayFrom(sight, x, y, z, radius);
  if (away < 0) return 'none';
  const { far, none } = reachOf(sight.dots, radius, thin);
  return away > none ? 'none' : away > far ? 'far' : 'near';
}
