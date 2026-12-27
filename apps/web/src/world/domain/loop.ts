/** How much of a spike a line may go through instead of over it. */
const tolerance = 2.2;

/**
 * The heights of a line that goes round a place, from the ones of the ground under it, a full turn.
 * It is a hoop laid on the ground: it leans as the ground does, and it does not bend. A hoop looks
 * like a hoop from everywhere. With any wave of its own, from low down it looks like a bow.
 */
export function smoothLoop(ground: readonly number[]): readonly number[] {
  const count = ground.length;
  const angles = ground.map((_, index) => (index / count) * Math.PI * 2);
  const average = (values: readonly number[]) =>
    values.reduce((sum, value) => sum + value, 0) / count;
  const base = average(ground);
  const cos = 2 * average(ground.map((y, at) => y * Math.cos(angles[at] ?? 0)));
  const sin = 2 * average(ground.map((y, at) => y * Math.sin(angles[at] ?? 0)));
  const leaning = angles.map((angle) => base + cos * Math.cos(angle) + sin * Math.sin(angle));
  const over = Math.max(0, ...ground.map((y, index) => y - (leaning[index] ?? 0)));
  return leaning.map((y) => y + Math.min(tolerance, over));
}
