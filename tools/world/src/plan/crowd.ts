import { left } from './canvas.ts';
import { whole } from './lens.ts';
import { far, long, type OnSheet } from './vector.ts';

/**
 * Whoever draws a plan leaves out what does not fit: ten lines in the width of two are a stain. What has already been
 * drawn is remembered, with its direction, and a line that goes along another one is not drawn twice.
 */
export function createCrowd() {
  const cell = 1.25;
  const across = Math.ceil((whole.width - left) / cell) + 2;
  const drawn = new Uint8Array(across * (Math.ceil(whole.height / cell) + 2));
  const block = 7;
  const blocks = Math.ceil((whole.width - left) / block) + 2;
  const ink = new Float32Array(blocks * (Math.ceil(whole.height / block) + 2));
  const cellOf = ([x, y]: OnSheet) =>
    (Math.floor(y / cell) + 1) * across + Math.floor((x - left) / cell) + 1;
  const blockOf = ([x, y]: OnSheet) =>
    (Math.floor(y / block) + 1) * blocks + Math.floor((x - left) / block) + 1;
  /** The parts of a line that have room. `most` is how much ink a bit of paper may already have. */
  return function fit(points: readonly OnSheet[], most: number, least: number): OnSheet[][] {
    const parts: OnSheet[][] = [];
    let part: OnSheet[] = [];
    let marks: [number, number, number][] = [];
    const close = (): void => {
      const length = long(part);
      if (part.length > 1 && length >= least) {
        parts.push(part);
        for (const [index, bit, where] of marks) {
          drawn[index] = (drawn[index] ?? 0) | bit;
          ink[where] = (ink[where] ?? 0) + 0.8;
        }
      }
      part = [];
      marks = [];
    };
    for (let index = 1; index < points.length; index++) {
      const [from, to] = [points[index - 1], points[index]];
      if (!from || !to) continue;
      const length = far(from, to);
      if (length === 0) continue;
      const angle = (Math.atan2(to[1] - from[1], to[0] - from[0]) + Math.PI * 2) % Math.PI;
      const bin = Math.round((angle / Math.PI) * 8) % 8;
      const alike = (1 << bin) | (1 << ((bin + 1) % 8)) | (1 << ((bin + 7) % 8));
      const steps = Math.max(1, Math.ceil(length / 0.8));
      for (let step = part.length === 0 ? 0 : 1; step <= steps; step++) {
        const point: OnSheet = [
          from[0] + ((to[0] - from[0]) * step) / steps,
          from[1] + ((to[1] - from[1]) * step) / steps,
        ];
        const here = cellOf(point);
        const where = blockOf(point);
        const isTaken =
          [0, 1, -1, across, -across].some((away) => ((drawn[here + away] ?? 0) & alike) !== 0) ||
          (ink[where] ?? 0) > most;
        if (isTaken) {
          close();
          continue;
        }
        // Only its corners are kept
        if (part.length > 1 && step > 1) part[part.length - 1] = point;
        else part.push(point);
        marks.push([here, 1 << bin, where]);
      }
    }
    close();
    return parts;
  };
}
