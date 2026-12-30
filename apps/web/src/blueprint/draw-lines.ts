import { shrink } from '../shared/stage/card-accounts.ts';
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

/** How much wider than the thickest line the pen uncovers, for its edges to be there too. In pixels of the screen. */
const aroundTheLine = 1.5;

/**
 * Two papers that nobody sees: the drawing as it will be, and what the pen has been over. The pen does not paint, it
 * uncovers the first one. Painting stretch over stretch left the lines darker than the finished ones, and when the hand
 * stopped all of them got lighter at once.
 *
 * They are the same two until the hand stops. Before, the pen painted with the finished drawing as its ink, and that is a
 * copy of all of it: whoever went down the page meanwhile made one in each frame, and Safari kept a hundred and sixty.
 */
export interface Underneath {
  readonly finished: LinePaper;
  readonly pen: LinePaper;
}

/** A paper as big as another one. Null where there is no room for it. */
function hiddenLike({ context, ...paper }: LinePaper): LinePaper | null {
  const { width, height } = context.canvas;
  const hidden = Object.assign(document.createElement('canvas'), { width, height });
  const own = hidden.getContext('2d');
  return own && { ...paper, context: own };
}

export function putUnderneath(paper: LinePaper): Underneath | null {
  const [finished, pen] = [hiddenLike(paper), hiddenLike(paper)];
  return finished && pen && { finished, pen };
}

/** They are as big as the screen, and a browser takes its time to notice that nobody needs them. */
export function throwAway({ finished, pen }: Underneath): void {
  for (const { context } of [finished, pen]) shrink(context.canvas);
}

/** Only what the pen has been over is seen of the finished drawing. */
export function uncover({ context }: LinePaper, { finished, pen }: Underneath): void {
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.globalCompositeOperation = 'copy';
  context.drawImage(pen.context.canvas, 0, 0);
  context.globalCompositeOperation = 'source-in';
  context.drawImage(finished.context.canvas, 0, 0);
  context.globalCompositeOperation = 'source-over';
}

/** The pen goes over what each stroke has grown since the last frame. False when nothing has. */
export function drawGrowth(
  pen: LinePaper,
  strokes: Strokes,
  placement: Placement,
  seconds: number,
  done: Float32Array,
): boolean {
  const path = new Path2D();
  let grows = false;
  for (let index = 0; index < strokes.count; index++) {
    const before = done[index] ?? 0;
    if (before >= 1) continue;
    const length = strokes.length[index] ?? 0;
    const now = strokeProgress(seconds, index, strokes.count, length * placement.scale);
    if (now <= before) continue;
    traceStretch(path, strokes, index, before * length, now * length);
    done[index] = now;
    grows = true;
  }
  if (!grows) return false;
  prepare(pen, placement);
  pen.context.lineWidth =
    widthOf(inks.length - 1, pen, placement) + (aroundTheLine * 2) / pen.density / placement.scale;
  pen.context.stroke(path);
  return true;
}

function traceStretch(
  path: Path2D,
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
      path.moveTo(x + dx * a, y + dy * a);
      path.lineTo(x + dx * b, y + dy * b);
    }
    walked += length;
  }
}
