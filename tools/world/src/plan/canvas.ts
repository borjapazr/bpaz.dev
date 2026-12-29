import { openSea } from '../../../../apps/web/src/blueprint/domain/sheet.ts';
import { whole } from './lens.ts';

/** Points of the canvas for each unit of the sheet. With fewer, a railing would hide behind its own edge. */
export const fine = 3;
/** Where it begins: the open sea is at the left of the first sheet. */
export const left = openSea.from;
export const [width, height] = [(whole.width - left) * fine, whole.height * fine] as const;

/** A corner of a face: where it falls on the sheet, and one over how far it is. */
export type Corner = readonly [x: number, y: number, near: number];

/** Nothing there: the sky. */
export const nothing = -1;

/**
 * What is in front of everything at each point of the plan. It keeps one over how far it is, which is what grows in a
 * straight line across a picture.
 */
export interface DepthCanvas {
  readonly nearest: Float32Array;
  readonly things: Int32Array;
  paint(corners: readonly [Corner, Corner, Corner], thing: number): void;
  /** Whether something this far would be seen there. An edge has its own faces at one side, and does not hide behind them. */
  shows(x: number, y: number, near: number): boolean;
  thingAt(x: number, y: number): number;
  nearAt(x: number, y: number): number;
}

export function createDepthCanvas(): DepthCanvas {
  const nearest = new Float32Array(width * height);
  const things = new Int32Array(width * height).fill(nothing);
  const indexAt = (x: number, y: number): number => {
    const [column, row] = [Math.floor((x - left) * fine), Math.floor(y * fine)];
    return column < 0 || row < 0 || column >= width || row >= height ? -1 : row * width + column;
  };
  return {
    nearest,
    things,
    paint([a, b, c], thing) {
      const [ax, bx, cx] = [(a[0] - left) * fine, (b[0] - left) * fine, (c[0] - left) * fine];
      const [ay, by, cy] = [a[1] * fine, b[1] * fine, c[1] * fine];
      const area = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
      if (area === 0) return;
      const top = Math.max(0, Math.floor(Math.min(ay, by, cy)));
      const bottom = Math.min(height - 1, Math.ceil(Math.max(ay, by, cy)));
      const start = Math.max(0, Math.floor(Math.min(ax, bx, cx)));
      const end = Math.min(width - 1, Math.ceil(Math.max(ax, bx, cx)));
      for (let row = top; row <= bottom; row++) {
        const y = row + 0.5;
        for (let column = start; column <= end; column++) {
          const x = column + 0.5;
          const v = ((x - ax) * (cy - ay) - (y - ay) * (cx - ax)) / area;
          if (v < 0) continue;
          const w = ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / area;
          if (w < 0 || v + w > 1) continue;
          const near = a[2] + (b[2] - a[2]) * v + (c[2] - a[2]) * w;
          const index = row * width + column;
          if (near <= (nearest[index] ?? 0)) continue;
          nearest[index] = near;
          things[index] = thing;
        }
      }
    },
    shows(x, y, near) {
      const middle = indexAt(x, y);
      if (middle < 0) return false;
      const least = near * 1.0016;
      for (const row of [-width, 0, width])
        for (const column of [-1, 0, 1])
          if ((nearest[middle + row + column] ?? Infinity) <= least) return true;
      return false;
    },
    thingAt: (x, y) => things[indexAt(x, y)] ?? nothing,
    nearAt: (x, y) => nearest[indexAt(x, y)] ?? 0,
  };
}
