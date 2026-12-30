import { smoothstep } from '../entrance/timeline.ts';

/** How he is, in radians: where he looks, and how high his left hand is. */
export interface TrasnoPose {
  readonly yaw: number;
  readonly pitch: number;
  readonly roll: number;
  /** From 0, down, to 1, over his head. */
  readonly hand: number;
  readonly waves: number;
  /** He goes from one foot to the other: one of them is shorter. */
  readonly limps: number;
}

/** Seconds from one hello to the next, and how long each one is. */
const every = 5.2;
const hello = 1.9;

/** To which side he looks in each of his thoughts. */
const looks = (thought: number): number => Math.sin(thought * 12.9898) * 0.34;

/** He is never still, because he is always about to do something. */
export function trasnoAt(seconds: number): TrasnoPose {
  const since = ((seconds % every) + every) % every;
  const up = smoothstep(0, 0.35, since) * (1 - smoothstep(hello - 0.3, hello, since));
  // As a bird, he looks at once, and then he thinks about it
  const thought = Math.floor(seconds / 1.6);
  const turned = smoothstep(0, 0.14, seconds / 1.6 - thought);
  return {
    yaw: (looks(thought - 1) + (looks(thought) - looks(thought - 1)) * turned) * (1 - up),
    pitch: 0.05 + Math.sin(seconds * 1.1) * 0.05,
    roll: Math.sin(seconds * 0.83) * 0.1 + up * 0.16,
    hand: up,
    waves: Math.sin(seconds * 11) * up,
    limps: Math.sin(seconds * 1.9) * 0.035,
  };
}
