import type { OnSheet } from './vector.ts';

export interface Stroke {
  readonly points: readonly OnSheet[];
  /** From 0, a hint, to 7. How each one is drawn is in `apps/web/src/blueprint/draw-lines.ts`. */
  readonly darkness: number;
}

/** As `decodeStrokes` of the website reads it: differences between points, in half units. */
export function encode(strokes: readonly Stroke[]): Uint8Array {
  const bytes: number[] = [];
  const write = (value: number): void => {
    let rest = value < 0 ? -value * 2 - 1 : value * 2;
    while (rest > 127) {
      bytes.push((rest & 127) | 128);
      rest >>>= 7;
    }
    bytes.push(rest);
  };
  let [x, y] = [0, 0];
  for (const { points, darkness } of strokes) {
    write(points.length);
    write(darkness);
    for (const [nextX, nextY] of points) {
      const [toX, toY] = [Math.round(nextX * 2), Math.round(nextY * 2)];
      write(toX - x);
      write(toY - y);
      [x, y] = [toX, toY];
    }
  }
  return Uint8Array.from(bytes);
}
