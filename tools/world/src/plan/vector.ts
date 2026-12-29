export type Vector = readonly [number, number, number];
export type OnSheet = readonly [x: number, y: number];

/** The number at a place of a list that is known to have it. */
export const at = (list: ArrayLike<number>, index: number): number => list[index] ?? 0;

export const less = (a: Vector, b: Vector): Vector => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a: Vector, b: Vector): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: Vector, b: Vector): Vector => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
export const unit = (a: Vector): Vector => {
  const length = Math.hypot(...a) || 1;
  return [a[0] / length, a[1] / length, a[2] / length];
};
export const between = (a: Vector, b: Vector, amount: number): Vector => [
  a[0] + (b[0] - a[0]) * amount,
  a[1] + (b[1] - a[1]) * amount,
  a[2] + (b[2] - a[2]) * amount,
];
/** Where a matrix of a GLB, which goes by columns, takes a point. */
export const moved = (matrix: ArrayLike<number>, [x, y, z]: Vector): Vector => [
  at(matrix, 0) * x + at(matrix, 4) * y + at(matrix, 8) * z + at(matrix, 12),
  at(matrix, 1) * x + at(matrix, 5) * y + at(matrix, 9) * z + at(matrix, 13),
  at(matrix, 2) * x + at(matrix, 6) * y + at(matrix, 10) * z + at(matrix, 14),
];
export const far = ([x, y]: OnSheet, [toX, toY]: OnSheet): number => Math.hypot(toX - x, toY - y);
export const long = (points: readonly OnSheet[]): number =>
  points.reduce((sum, point, index) => sum + far(points[index - 1] ?? point, point), 0);
