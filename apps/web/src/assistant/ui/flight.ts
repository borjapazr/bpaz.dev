interface Point {
  readonly x: number;
  readonly y: number;
}

/** How she is at a moment of the way: where, counted from where she lands, how much she leans and how much she shrinks. */
export interface Step extends Point {
  readonly lean: number;
  /** 1 is her own height. Before a jump, and when her feet touch, she is a bit less than that. */
  readonly tall: number;
}

/** How a bird goes from one place to another: she gathers strength, beats her wings, lets herself go and brakes. */
export interface Flight {
  readonly lasts: number;
  readonly steps: readonly Step[];
  /** How open a wing is at each moment: 1 is up, 0 is seen from its edge and -1 is down. */
  readonly wings: readonly number[];
}

/** Parts of the whole flight: until when she gathers strength, and from when her feet are on the bar. */
const jumps = 0.1;
export const touches = 0.92;
/** Of the time in the air: from when she only glides, and from when she brakes. */
const glides = 0.52;
const brakes = 0.74;
const steps = 44;
/** Enough for a beat to be a curve, and not a zigzag. */
const wingSteps = 96;
/** Milliseconds of a beat when she leaves, which is when she needs it. */
const beat = 178;

const between = (value: number) => Math.min(1, Math.max(0, value));
const soft = (value: number) => value * value * (3 - 2 * value);
/** From 0 to 1 and back to 0, without a corner at any of the two ends. */
const hill = (value: number) => Math.sin(between(value) * Math.PI) ** 2;

const inTheAir = (time: number) => between((time - jumps) / (touches - jumps));
/** She leaves fast and arrives slowly. */
const along = (time: number) => soft(inTheAir(time) ** 0.82);

function stepAt(time: number, { x, y }: Point, rises: number): Step {
  const air = inTheAir(time);
  const left = 1 - along(time);
  const high = rises * hill(air ** 0.78);
  // Which way she goes at this moment, from where she is a moment later
  const next = inTheAir(time + 0.02);
  const climbs = rises * (hill(next ** 0.78) - hill(air ** 0.78));
  const goes = Math.hypot(x, y) * (along(time + 0.02) - along(time)) + 1;
  const nose = Math.atan2(climbs, goes) * 26 + 17 * hill((air - brakes) / (1 - brakes));
  const gathers = hill(time / jumps);
  const lands = hill((time - touches) / (1 - touches));
  return {
    x: x * left,
    y: y * left - high + 3 * gathers,
    lean: -Math.sign(-x || 1) * nose,
    tall: 1 - 0.13 * gathers - 0.07 * lands,
  };
}

function wingAt(time: number, lasts: number): number {
  const air = inTheAir(time);
  // While she gathers strength they are already on their way up
  if (air <= 0) return 0.22 + 0.78 * soft(between(time / jumps));
  if (air >= 1) return 0;
  const seconds = (touches - jumps) * lasts;
  if (air > brakes) {
    // Two wide beats against the air, and she folds them
    const part = (air - brakes) / (1 - brakes);
    return Math.cos(part * Math.PI * 4) * (1 - soft(part) * 0.7) * 0.9 + 0.1;
  }
  const beats = Math.cos((air * seconds * 2 * Math.PI) / beat);
  const strength = 1 - soft(between((air - glides + 0.14) / 0.14));
  const comesBack = soft(between((air - brakes + 0.07) / 0.07));
  // Gliding they are a bit over her back, and not quite still
  return (
    beats * strength +
    (0.58 + 0.05 * Math.sin(air * 40)) * (1 - strength) * (1 - comesBack) +
    comesBack
  );
}

/** `from` is where she was, seen from where she is going to be. Null if it is not worth opening the wings. */
export function flightFrom(from: Point): Flight | null {
  const far = Math.hypot(from.x, from.y);
  if (far < 24) return null;
  // Across the whole bar she takes her time
  const lasts = Math.min(1450, 640 + far * 0.8);
  // The farther she goes, the higher the arc
  const rises = Math.min(172, 40 + far * 0.2);
  return {
    lasts,
    steps: Array.from({ length: steps + 1 }, (_, step) => stepAt(step / steps, from, rises)),
    wings: Array.from({ length: wingSteps + 1 }, (_, step) => wingAt(step / wingSteps, lasts)),
  };
}
