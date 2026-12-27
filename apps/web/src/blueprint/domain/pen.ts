/** The hand starts at the lighthouse and goes towards the horizon, with several pencils at once. */
export const drawingSeconds = 2.9;

export function strokeStart(index: number, count: number): number {
  const unevenness = (((index * 7919) % 97) / 97) * 0.16;
  return 0.12 + 1.85 * (index / count) ** 0.82 + unevenness;
}

export function strokeSeconds(lengthOnScreen: number): number {
  return Math.min(0.75, 0.12 + lengthOnScreen / 1500);
}

/** How much of a stroke is on the paper at a given moment, from 0 to 1. */
export function strokeProgress(
  seconds: number,
  index: number,
  count: number,
  lengthOnScreen: number,
): number {
  const progress = (seconds - strokeStart(index, count)) / strokeSeconds(lengthOnScreen);
  return Math.min(1, Math.max(0, progress));
}
