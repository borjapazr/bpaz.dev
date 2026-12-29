import { strokeProgress } from './domain/pen.ts';
import type { Strokes } from './domain/strokes.ts';
import type { Placement } from './domain/view.ts';

/**
 * How each stroke is drawn, from the faintest to the darkest. As in any plan the weight says what matters: what ends a
 * shape is thicker, and what is inside it, or far away, is fine. The width is in pixels of a screen of twice the points.
 */
const inks = [
  { alpha: 0.16, width: 1.05 },
  { alpha: 0.3, width: 1.1 },
  { alpha: 0.4, width: 1.15 },
  { alpha: 0.52, width: 1.3 },
  { alpha: 0.64, width: 1.55 },
  { alpha: 0.74, width: 1.8 },
  { alpha: 0.82, width: 1.9 },
  { alpha: 0.9, width: 2 },
] as const;

export interface LinePaper {
  readonly context: CanvasRenderingContext2D;
  readonly width: number;
  readonly height: number;
  readonly density: number;
  readonly ink: string;
}

/** One path per darkness, in sheet units: the finished drawing is eight strokes for the canvas. */
export function buildPaths(strokes: Strokes): Path2D[] {
  const paths = inks.map(() => new Path2D());
  for (let index = 0; index < strokes.count; index++) {
    const path = paths[strokes.darkness[index] ?? 0];
    const first = strokes.start[index] ?? 0;
    const last = first + (strokes.size[index] ?? 0);
    for (let point = first; point < last; point++) {
      const x = strokes.points[point * 2] ?? 0;
      const y = strokes.points[point * 2 + 1] ?? 0;
      if (point === first) path?.moveTo(x, y);
      else path?.lineTo(x, y);
    }
  }
  return paths;
}

/** On a screen of one point for each pixel a line cannot be finer than that. */
const widthOf = (level: number, { density }: LinePaper, { scale }: Placement): number =>
  ((inks[level]?.width ?? 1) * (density < 1.5 ? 0.92 : 1)) / density / scale;

function prepare({ context, density, ink }: LinePaper, { scale, x, y }: Placement): void {
  context.setTransform(density * scale, 0, 0, density * scale, density * x, density * y);
  context.lineCap = 'round';
  context.strokeStyle = ink;
}

export function clearPaper({ context, width, height, density }: LinePaper): void {
  context.setTransform(density, 0, 0, density, 0, 0);
  context.clearRect(0, 0, width, height);
}

export function drawFinished(
  paper: LinePaper,
  paths: readonly Path2D[],
  placement: Placement,
): void {
  prepare(paper, placement);
  for (const [level, path] of paths.entries()) {
    paper.context.globalAlpha = inks[level]?.alpha ?? 1;
    paper.context.lineWidth = widthOf(level, paper, placement);
    paper.context.stroke(path);
  }
  paper.context.globalAlpha = 1;
}

/** Adds only what each stroke has grown since the last frame. Nothing is ever painted twice. */
export function drawGrowth(
  paper: LinePaper,
  strokes: Strokes,
  placement: Placement,
  seconds: number,
  done: Float32Array,
): void {
  prepare(paper, placement);
  const { context } = paper;
  for (const [level, { alpha }] of inks.entries()) {
    context.beginPath();
    for (let index = 0; index < strokes.count; index++) {
      if (strokes.darkness[index] !== level) continue;
      const before = done[index] ?? 0;
      if (before >= 1) continue;
      const length = strokes.length[index] ?? 0;
      const now = strokeProgress(seconds, index, strokes.count, length * placement.scale);
      if (now <= before) continue;
      traceStretch(context, strokes, index, before * length, now * length);
      done[index] = now;
    }
    context.globalAlpha = alpha;
    context.lineWidth = widthOf(level, paper, placement);
    context.stroke();
  }
  context.globalAlpha = 1;
}

function traceStretch(
  context: CanvasRenderingContext2D,
  { points, start, size }: Strokes,
  index: number,
  from: number,
  to: number,
): void {
  const first = start[index] ?? 0;
  const last = first + (size[index] ?? 0) - 1;
  let walked = 0;
  for (let point = first; point < last && walked < to; point++) {
    const x = points[point * 2] ?? 0;
    const y = points[point * 2 + 1] ?? 0;
    const dx = (points[point * 2 + 2] ?? 0) - x;
    const dy = (points[point * 2 + 3] ?? 0) - y;
    const length = Math.hypot(dx, dy);
    if (walked + length > from && length > 0) {
      const a = Math.max(0, (from - walked) / length);
      const b = Math.min(1, (to - walked) / length);
      context.moveTo(x + dx * a, y + dy * a);
      context.lineTo(x + dx * b, y + dy * b);
    }
    walked += length;
  }
}
