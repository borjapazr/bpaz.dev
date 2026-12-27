import type { Glance } from './greeting.ts';

/** On the stone bench, in front of the house of the palm tree. Who sits there looks at the road. */
export const benchPlace = { x: 44.25, y: 4.627, z: -10.66, turn: 0 } as const;
export const sitterTall = 1.3;
/** Where his eyes are, sitting. */
export const sitterEyes = 0.62 * sitterTall;
/** From how near he sees somebody, between two sums. */
const near = 14;

/** Seconds that he writes, and seconds that he thinks about it. */
const writes = 7.5;
const thinks = 4;
export const sumTakes = writes + thinks;

const soft = (value: number) => {
  const amount = Math.min(1, Math.max(0, value));
  return amount * amount * (3 - 2 * amount);
};

export interface Sitter {
  /** The arm that writes: to the side, and up from the paper. */
  readonly sweep: number;
  readonly lift: number;
  readonly head: Glance;
}

/** On the paper, a bit down and to the right hand. */
const onPaper: Glance = { yaw: -0.12, pitch: -0.42 };
/** The answer is always up there, on the left. */
const onTheSky: Glance = { yaw: 0.5, pitch: 0.24 };

const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;

/** What he does at a moment. `visitor` is how to look at whoever has come, and how far they are. */
export function sitterAt(
  seconds: number,
  visitor: { readonly glance: Glance; readonly away: number } | null = null,
): Sitter {
  const time = ((seconds % sumTakes) + sumTakes) % sumTakes;
  const thinking = soft((time - writes) / 0.7) * (1 - soft((time - sumTakes + 0.6) / 0.6));
  const looks = visitor && visitor.away < near ? visitor.glance : onTheSky;
  // One figure after another, and a longer way back at the end of each row
  const along = (time * 0.42) % 1;
  const row = along < 0.86 ? along / 0.86 : 1 - (along - 0.86) / 0.14;
  const figure = Math.sin(time * 17) * 0.018 + Math.sin(time * 11.3) * 0.012;
  const writing = 1 - thinking;
  return {
    sweep: (mix(0.07, -0.09, row) + figure) * writing,
    lift: thinking * 0.16 + Math.max(0, Math.sin(time * 5.7)) * 0.012 * writing,
    head: {
      yaw: mix(onPaper.yaw + (0.5 - row) * 0.06, looks.yaw, thinking),
      pitch: mix(onPaper.pitch, looks.pitch, thinking),
    },
  };
}
