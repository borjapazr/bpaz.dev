import { far, type OnSheet } from './vector.ts';

/** Fewer points for the same line: the ones that nobody would miss at this distance. */
export function simplify(points: readonly OnSheet[], most: number): OnSheet[] {
  const [first, last] = [points[0], points.at(-1)];
  if (!first || !last || points.length < 3) return [...points];
  const length = far(first, last);
  let [worst, where] = [0, 0];
  for (const [index, [x, y]] of points.entries()) {
    const away =
      length < 1e-6
        ? far(first, [x, y])
        : Math.abs((last[0] - first[0]) * (first[1] - y) - (first[0] - x) * (last[1] - first[1])) /
          length;
    if (away > worst) [worst, where] = [away, index];
  }
  if (worst <= most) return [first, last];
  return [
    ...simplify(points.slice(0, where + 1), most),
    ...simplify(points.slice(where), most).slice(1),
  ];
}

/** Each point in the middle of the ones around it. What comes from a grid goes by steps, and the hand does not. */
export function round(points: readonly OnSheet[], reach: number): OnSheet[] {
  const isClosed = points.length > 8 && points[0]?.join() === points.at(-1)?.join();
  const count = isClosed ? points.length - 1 : points.length;
  return points.map((point, index): OnSheet => {
    const most = isClosed ? reach : Math.min(reach, index, count - 1 - index);
    let [x, y] = [0, 0];
    for (let step = -most; step <= most; step++) {
      const [nearX, nearY] = points[(index + step + count) % count] ?? point;
      x += nearX;
      y += nearY;
    }
    return [x / (most * 2 + 1), y / (most * 2 + 1)];
  });
}

/** The parts of a line between two verticals. One that goes on in the next sheet is cut where the sheet ends. */
export function inside(points: readonly OnSheet[], from: number, to: number): OnSheet[][] {
  const isIn = ([x]: OnSheet) => x >= from && x <= to;
  const parts: OnSheet[][] = [[]];
  for (const [index, point] of points.entries()) {
    const before = points[index - 1];
    if (before && isIn(point) !== isIn(before)) {
      const edge = Math.min(point[0], before[0]) < from ? from : to;
      const amount = (edge - before[0]) / (point[0] - before[0]);
      const cut: OnSheet = [edge, before[1] + (point[1] - before[1]) * amount];
      if (isIn(point)) parts.push([cut]);
      else parts.at(-1)?.push(cut);
    }
    if (isIn(point)) parts.at(-1)?.push(point);
  }
  return parts.filter((part) => part.length > 1);
}
