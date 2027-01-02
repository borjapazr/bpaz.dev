/** How much of a spike a line may go through instead of over it. */
const tolerance = 2.2;
/**
 * How much a hoop may lean: metres that go up in each metre. On a hillside it would lean as the hill, and what stands there
 * does not: from some sides it was seen from its edge, as a line that goes through the house.
 */
const steepest = 0.14;

/**
 * The heights of a line that goes round a place, from the ones of the ground under it, a full turn.
 * It is a hoop laid on the ground: it leans as the ground does, and it does not bend. A hoop looks
 * like a hoop from everywhere. With any wave of its own, from low down it looks like a bow.
 */
export function smoothLoop(ground: readonly number[], radius: number): readonly number[] {
  const count = ground.length;
  const angles = ground.map((_, index) => (index / count) * Math.PI * 2);
  const average = (values: readonly number[]) =>
    values.reduce((sum, value) => sum + value, 0) / count;
  const base = average(ground);
  const cos = 2 * average(ground.map((y, at) => y * Math.cos(angles[at] ?? 0)));
  const sin = 2 * average(ground.map((y, at) => y * Math.sin(angles[at] ?? 0)));
  const slope = Math.hypot(cos, sin) / radius;
  const less = Math.min(1, steepest / Math.max(slope, 1e-6));
  const leaning = angles.map(
    (angle) => base + less * (cos * Math.cos(angle) + sin * Math.sin(angle)),
  );
  const over = Math.max(0, ...ground.map((y, index) => y - (leaning[index] ?? 0)));
  return leaning.map((y) => y + Math.min(tolerance, over));
}
