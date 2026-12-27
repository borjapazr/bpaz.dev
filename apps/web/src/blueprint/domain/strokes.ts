export interface Strokes {
  readonly count: number;
  /** First point, number of points, darkness (0 to 7) and length of each stroke. */
  readonly start: Uint32Array;
  readonly size: Uint32Array;
  readonly darkness: Uint8Array;
  readonly length: Float32Array;
  /** Points on the sheet, x and y alternating. */
  readonly points: Float32Array;
}

const darknessLevels = 8;

/**
 * Reads the strokes of the drawing. They come as differences between points, in half units and
 * with a variable number of bytes: that is how eleven thousand strokes fit in 76 KB.
 */
export function decodeStrokes(bytes: Uint8Array): Strokes {
  let offset = 0;
  const next = (): number => {
    let value = 0;
    let shift = 0;
    let byte: number;
    do {
      byte = bytes[offset++] ?? 0;
      value |= (byte & 0x7f) << shift;
      shift += 7;
    } while (byte & 0x80);
    return value & 1 ? -(value + 1) / 2 : value / 2;
  };

  const start: number[] = [];
  const size: number[] = [];
  const darkness: number[] = [];
  const length: number[] = [];
  const points: number[] = [];
  let x = 0;
  let y = 0;
  while (offset < bytes.length) {
    const count = next();
    const level = next();
    if (count < 1 || level < 0 || level >= darknessLevels) throw new Error('Damaged strokes file');
    start.push(points.length / 2);
    size.push(count);
    darkness.push(level);
    let total = 0;
    for (let index = 0; index < count; index++) {
      const dx = next() / 2;
      const dy = next() / 2;
      x += dx;
      y += dy;
      points.push(x, y);
      if (index > 0) total += Math.hypot(dx, dy);
    }
    length.push(total);
  }

  return {
    count: start.length,
    start: Uint32Array.from(start),
    size: Uint32Array.from(size),
    darkness: Uint8Array.from(darkness),
    length: Float32Array.from(length),
    points: Float32Array.from(points),
  };
}
