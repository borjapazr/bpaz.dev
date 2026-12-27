/** How much of a spike a line may go through instead of over it. */
const tolerance = 2.2;
const waves = 2;

/**
 * The heights of a line that goes round a place, from the ones of the ground under it, a full turn.
 * A hand that draws it does not follow every stone: it knows whether the ground goes up or down, and
 * keeps a little over it. Following it all, the line round the lighthouse was a bow.
 */
export function smoothLoop(ground: readonly number[]): readonly number[] {
  const count = ground.length;
  const angles = ground.map((_, index) => (index / count) * Math.PI * 2);
  const average = (values: readonly number[]) =>
    values.reduce((sum, value) => sum + value, 0) / count;
  const base = average(ground);
  const parts = Array.from({ length: waves }, (_, index) => {
    const times = index + 1;
    return {
      times,
      cos: 2 * average(ground.map((y, at) => y * Math.cos((angles[at] ?? 0) * times))),
      sin: 2 * average(ground.map((y, at) => y * Math.sin((angles[at] ?? 0) * times))),
    };
  });
  const smooth = angles.map((angle) =>
    parts.reduce(
      (sum, { times, cos, sin }) =>
        sum + cos * Math.cos(angle * times) + sin * Math.sin(angle * times),
      base,
    ),
  );
  const over = Math.max(0, ...ground.map((y, index) => y - (smooth[index] ?? 0)));
  return smooth.map((y) => y + Math.min(tolerance, over));
}
