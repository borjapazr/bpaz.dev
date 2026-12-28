import { smoothstep } from '../entrance/timeline.ts';

/** Nobody welds without stopping: he does a stretch, looks at it and goes on. Seconds of each stretch. */
const stretches = [
  [1.2, 4.1],
  [5.3, 6.7],
  [10.4, 14.7],
  [17.2, 19.3],
  [20.2, 23.6],
] as const;
const round = 28;

const timeIn = (seconds: number) => ((seconds % round) + round) % round;

/** From 0 to 1, whether he is at it. It begins some time before the arc and ends some time later. */
export function burnsAt(seconds: number, before: number, after: number): number {
  const time = timeIn(seconds);
  return stretches.reduce(
    (most, [from, to]) =>
      Math.max(
        most,
        smoothstep(from - before - 0.35, from - before + 0.15, time) *
          (1 - smoothstep(to + after - 0.2, to + after + 0.35, time)),
      ),
    0,
  );
}

/** How strong the arc is, from 0 to 1. It trembles, as all of them do. */
export function arcIn(seconds: number): number {
  const time = timeIn(seconds);
  const burning = stretches.reduce(
    (most, [from, to]) =>
      Math.max(most, smoothstep(from, from + 0.12, time) * (1 - smoothstep(to - 0.08, to, time))),
    0,
  );
  const trembles = 0.72 + 0.28 * Math.sin(seconds * 47) * Math.sin(seconds * 19.3);
  return burning * trembles;
}
