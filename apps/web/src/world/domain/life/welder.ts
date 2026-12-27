import { smoothstep } from '../entrance/timeline.ts';

/** Where iron meets iron: at the end of his hands, as `art/pieces/village.py` left him. */
export const joint = { x: 39.55, y: 5.17, z: -12.02 } as const;
/** From the joint to the floor. */
export const drop = 0.54;

/** Nobody welds without stopping: he does a stretch, looks at it and goes on. Seconds of each stretch. */
const stretches = [
  [0.6, 3.5],
  [4.7, 6.1],
  [8.4, 12.7],
  [15.2, 17.3],
  [18.2, 21.6],
] as const;
const round = 24;

/** How strong the arc is, from 0 to 1. It trembles, as all of them do. */
export function arcAt(seconds: number): number {
  const time = ((seconds % round) + round) % round;
  const burning = stretches.reduce(
    (most, [from, to]) =>
      Math.max(most, smoothstep(from, from + 0.12, time) * (1 - smoothstep(to - 0.08, to, time))),
    0,
  );
  const trembles = 0.72 + 0.28 * Math.sin(seconds * 47) * Math.sin(seconds * 19.3);
  return burning * trembles;
}
