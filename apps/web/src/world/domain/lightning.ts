/** Seconds of each stretch of a storm. In most of them there is one strike, and never two. */
const stretch = 7;
/** Of each ten stretches, how many have one. */
const often = 0.84;
/** Seconds that it takes for everything to be dark again. */
export const flashTakes = 0.75;
/** Metres. Nearer it would fall on somebody, and farther it would not be seen under the clouds. */
const nearest = 190;
const farthest = 520;

export interface Strike {
  /** Which one it is, to know it from the one before. */
  readonly index: number;
  /** Seconds since it fell. */
  readonly since: number;
  /** How far to the side of where one looks, in radians. Most of them can be seen, and some only light up the sky. */
  readonly aside: number;
  /** In metres. */
  readonly far: number;
}

/** A number from 0 to 1 that is always the same for the same strike. */
export function luckOf(index: number, which: number): number {
  const value = Math.sin(index * 127.1 + which * 311.7 + 7.3) * 43_758.5453;
  return value - Math.floor(value);
}

/** The last strike of the storm, if it is of this stretch. Null while the sky gets ready. */
export function strikeAt(seconds: number): Strike | null {
  const index = Math.floor(seconds / stretch);
  if (luckOf(index, 0) > often) return null;
  const since = seconds - index * stretch - luckOf(index, 1) * (stretch - flashTakes - 0.3);
  if (since < 0) return null;
  return {
    index,
    since,
    aside: (luckOf(index, 2) - 0.5) * 1.5,
    far: nearest + luckOf(index, 3) * (farthest - nearest),
  };
}

const pulse = (since: number, at: number, rises: number, falls: number) =>
  since < at ? Math.max(0, 1 - (at - since) / rises) : Math.exp(-(since - at) / falls);

/**
 * How much light there is, from 0 to 1. It falls, and what is left of it falls again by the same way. Two times and no
 * more: three flashes in a second can hurt somebody (WCAG 2.3.1).
 */
export function flashAt(since: number): number {
  if (since < 0 || since > flashTakes) return 0;
  const fades = Math.min(1, (flashTakes - since) / 0.2);
  return Math.min(1, pulse(since, 0.05, 0.05, 0.05) + pulse(since, 0.24, 0.03, 0.13) * 0.7) * fades;
}

/** Seconds that its thunder takes to get here, and how loud it comes. The map is small, and so is the wait. */
export const thunderOf = ({ far }: Pick<Strike, 'far'>) => ({
  wait: 0.3 + far / 230,
  loud: 1 - (far - nearest) / (farthest - nearest) / 2,
});

export type BoltPoint = readonly [aside: number, up: number];
export interface BoltPart {
  readonly points: readonly BoltPoint[];
  /** The way that it takes to the ground is the brightest one, and the others get lost in the air. */
  readonly bright: number;
}
export const stepsOfBolt = { trunk: 16, branch: 6, branches: 4 } as const;

/** The way of a strike, from the cloud, 1, to the ground, 0, and what goes out to its sides. In parts of its height. */
export function boltOf(index: number): readonly BoltPart[] {
  const { trunk, branch, branches } = stepsOfBolt;
  const drift = (luckOf(index, 4) - 0.5) * 0.36;
  const main = Array.from({ length: trunk + 1 }, (_, step): BoltPoint => {
    const part = step / trunk;
    const shakes = Math.sin(part * Math.PI) * 0.6 + 0.4;
    return [drift * part + (luckOf(index, 10 + step) - 0.5) * 0.085 * shakes, 1 - part];
  });
  return [
    { points: main, bright: 1 },
    ...Array.from({ length: branches }, (_, number): BoltPart => {
      const from = main[3 + number * 3] ?? [0, 0.5];
      const way = luckOf(index, 40 + number) > 0.5 ? 1 : -1;
      const long = 0.09 + luckOf(index, 50 + number) * 0.13;
      return {
        bright: 0.42,
        points: Array.from({ length: branch + 1 }, (_step, step): BoltPoint => {
          const part = step / branch;
          const own = (luckOf(index, 60 + number * 10 + step) - 0.5) * 0.03 * Math.sign(step);
          return [from[0] + way * long * part + own, from[1] - long * 0.95 * part + own * 0.5];
        }),
      };
    }),
  ];
}
