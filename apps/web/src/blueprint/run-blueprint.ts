import { stageCover } from '../shared/stage/stage-cover.ts';
import { stageDrawing } from '../shared/stage/stage-drawing.ts';
import type { Light } from './domain/light.ts';
import { drawingSeconds } from './domain/pen.ts';
import { lantern, type Point } from './domain/sheet.ts';
import type { Strokes } from './domain/strokes.ts';
import {
  isViewName,
  type Milestone,
  mixViews,
  type Opening,
  type Placement,
  placeSheet,
  type View,
  viewAt,
} from './domain/view.ts';
import { drawLight } from './draw-light.ts';
import { buildPaths, clearPaper, drawFinished, drawGrowth, type LinePaper } from './draw-lines.ts';
import { loadStrokes, loadWorldPicture } from './load-sheet.ts';

/** Places that the light visits when nobody guides it, on the sheet. */
const walk: readonly Point[] = [
  { x: 1590, y: 360 },
  { x: 960, y: 350 },
  { x: 1310, y: 570 },
  { x: 1240, y: 170 },
  { x: 1420, y: 270 },
  { x: 460, y: 470 },
  { x: 1880, y: 530 },
];
const secondsPerPlace = 3.6;
const secondsUntilItWanders = 6.5;

interface Canvases {
  readonly lines: HTMLCanvasElement;
  readonly light: HTMLCanvasElement;
}

/** Runs the living drawing. Returns how to stop it. */
export function runBlueprint({ lines, light: lightCanvas }: Canvases): () => void {
  const abort = new AbortController();
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const linePaper = paperOf(lines);
  const lightPaper = paperOf(lightCanvas);
  if (!linePaper || !lightPaper) return () => {};

  let papers = resize(lines, lightCanvas, linePaper, lightPaper);
  let strokes: Strokes | null = null;
  let paths: Path2D[] = [];
  let picture: ImageBitmap | null = null;
  let growth = new Float32Array(0);
  let startedAt = 0;
  let finished = false;
  let milestones = readMilestones();
  let gap = readGap();
  let view: View = viewAt(milestones, middleOfScreen());
  let drawnView: View | null = null;
  let drawnGap = Number.NaN;
  let frame = 0;
  let before = 0;

  const pointer = { x: 0, y: 0, at: Number.NEGATIVE_INFINITY };
  const pool = { x: 0, y: 0, strength: 0, placed: false };

  const tick = (now: number): void => {
    frame = requestAnimationFrame(tick);
    if (!strokes || stageCover.isCovered || document.hidden) {
      before = now;
      return;
    }
    const elapsed = Math.min(0.1, (now - before) / 1000);
    before = now;
    const target = viewAt(milestones, middleOfScreen());
    view = calm ? target : approach(view, target, elapsed);
    const opening = gap && { ...gap, centre: gap.centre - scrollY };
    const placement = placeSheet(papers.lines.width, papers.lines.height, view, opening);
    stageDrawing.place(placement, lines.parentElement);
    // The window moves with the page, so scrolling is enough to draw again
    const moved = view !== drawnView || (view.window > 0 && opening?.centre !== drawnGap);

    const seconds = (now - startedAt) / 1000;
    if (moved) {
      veil(lines, view, opening);
      clearPaper(papers.lines);
      growth.fill(0);
    }
    if (calm || seconds >= drawingSeconds) {
      if (moved || !finished) drawFinished(papers.lines, paths, placement);
      finished = true;
    } else {
      drawGrowth(papers.lines, strokes, placement, seconds, growth);
    }
    drawnView = view;
    drawnGap = opening?.centre ?? Number.NaN;

    if (seconds > 1.75 || calm) moveLight(now, elapsed, placement, opening);
  };

  const moveLight = (
    now: number,
    elapsed: number,
    placement: Placement,
    opening: Opening | null,
  ): void => {
    const guided = (now - pointer.at) / 1000 < secondsUntilItWanders;
    const { width, height } = papers.light;
    const band =
      opening && view.window > 0.5 ? opening : { centre: height * 0.45, height: height * 0.7 };
    const goal = guided ? pointer : nextStop(now, placement, width, band);
    if (!pool.placed) {
      Object.assign(pool, { x: goal.x, y: goal.y, placed: true });
    }
    const speed = calm ? 1 : 1 - Math.exp(-elapsed * (guided ? 8 : 1.9));
    pool.x += (goal.x - pool.x) * speed;
    pool.y += (goal.y - pool.y) * speed;
    pool.strength += (1 - pool.strength) * (calm ? 1 : 1 - Math.exp(-elapsed * 2.4));
    const radius = Math.min(236, Math.max(108, Math.min(width, height) * 0.215));
    const light: Light = {
      source: toScreen(lantern, placement),
      pool,
      radius: radius * (guided ? 1 : 0.8),
    };
    drawLight(papers.light, light, placement, picture, pool.strength, now / 1000);
  };

  const onPointer = (event: PointerEvent): void => {
    // A finger is also moving the page: only touching guides the light
    if (event.pointerType !== 'mouse' && event.type !== 'pointerdown') return;
    Object.assign(pointer, { x: event.clientX, y: event.clientY, at: performance.now() });
  };
  const measure = (): void => {
    papers = resize(lines, lightCanvas, linePaper, lightPaper);
    milestones = readMilestones();
    gap = readGap();
    drawnView = null;
  };
  const repaint = (): void => {
    papers = { lines: { ...papers.lines, ink: inkColour() }, light: papers.light };
    drawnView = null;
  };

  addEventListener('pointermove', onPointer, { passive: true, signal: abort.signal });
  addEventListener('pointerdown', onPointer, { passive: true, signal: abort.signal });
  addEventListener('resize', measure, { signal: abort.signal });
  // A new page brings new sections and a new height
  const pages = new ResizeObserver(measure);
  pages.observe(document.body);
  const theme = new MutationObserver(repaint);
  theme.observe(document.documentElement, { attributeFilter: ['data-theme'] });

  void (async () => {
    try {
      strokes = await loadStrokes(abort.signal);
      paths = buildPaths(strokes);
      growth = new Float32Array(strokes.count);
      startedAt = performance.now();
      before = startedAt;
      frame = requestAnimationFrame(tick);
      await whenIdle();
      picture = await loadWorldPicture(abort.signal);
    } catch (error) {
      // Without the drawing the site is still complete: it is a background
      if (!abort.signal.aborted) console.warn(error);
    }
  })();

  return () => {
    abort.abort();
    cancelAnimationFrame(frame);
    pages.disconnect();
    theme.disconnect();
    picture?.close();
  };
}

function paperOf(canvas: HTMLCanvasElement): CanvasRenderingContext2D | null {
  return canvas.getContext('2d');
}

function resize(
  lines: HTMLCanvasElement,
  light: HTMLCanvasElement,
  lineContext: CanvasRenderingContext2D,
  lightContext: CanvasRenderingContext2D,
): { lines: LinePaper; light: LinePaper } {
  const width = lines.clientWidth;
  const height = lines.clientHeight;
  const density = Math.min(2, devicePixelRatio || 1);
  for (const canvas of [lines, light]) {
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
  }
  const common = { width, height, density, ink: inkColour() };
  return {
    lines: { context: lineContext, ...common },
    light: { context: lightContext, ...common },
  };
}

function inkColour(): string {
  return getComputedStyle(document.documentElement).getPropertyValue('--ink').trim();
}

/** Paper comes back on the side where the text goes. The style sheet turns this into a mask. */
function veil(canvas: HTMLCanvasElement, view: View, opening: Opening | null): void {
  const { style } = canvas.parentElement ?? canvas;
  style.setProperty('--veil-start', view.veilStart.toFixed(3));
  style.setProperty('--veil-end', view.veilEnd.toFixed(3));
  style.setProperty('--alone', view.alone.toFixed(3));
  style.setProperty('--window', opening ? view.window.toFixed(3) : '0');
  style.setProperty('--window-centre', `${opening?.centre.toFixed(1) ?? 0}px`);
  style.setProperty('--window-half', `${((opening?.height ?? 0) / 2).toFixed(1)}px`);
}

function middleOfScreen(): number {
  return scrollY + innerHeight / 2;
}

function readMilestones(): Milestone[] {
  return [...document.querySelectorAll<HTMLElement>('[data-view]')].flatMap((element) => {
    const name = element.dataset['view'];
    if (!isViewName(name)) return [];
    const box = element.getBoundingClientRect();
    return [{ view: name, centre: box.top + scrollY + box.height / 2 }];
  });
}

/** Pages can leave a gap for the drawing. It only has a height on a phone. */
function readGap(): Opening | null {
  const box = document.querySelector('[data-window]')?.getBoundingClientRect();
  return box && box.height > 0
    ? { centre: box.top + scrollY + box.height / 2, height: box.height }
    : null;
}

/** The light only visits what is on the screen, away from the text. */
function nextStop(now: number, placement: Placement, width: number, band: Opening): Point {
  const visible = walk
    .map((point) => toScreen(point, placement))
    .filter(
      ({ x, y }) =>
        x > width * 0.12 && x < width * 0.92 && Math.abs(y - band.centre) < band.height / 2,
    );
  const stop = visible[Math.floor(now / 1000 / secondsPerPlace) % Math.max(1, visible.length)];
  return stop ?? toScreen(lantern, placement);
}

function toScreen(point: Point, { scale, x, y }: Placement): Point {
  return { x: x + point.x * scale, y: y + point.y * scale };
}

/** Follows the scroll with a little delay, and really stops when it arrives. */
function approach(from: View, to: View, elapsed: number): View {
  const distance =
    Math.abs(from.focus.x - to.focus.x) +
    Math.abs(from.zoom - to.zoom) * 500 +
    Math.abs(from.veilStart - to.veilStart) * 200 +
    Math.abs(from.alone - to.alone) * 200;
  if (distance < 0.2) return distance === 0 ? from : to;
  return mixViews(from, to, inverseSmooth(1 - Math.exp(-elapsed * 9)));
}

/** `mixViews` eases its amount. This undoes it, so the approach has an even speed. */
function inverseSmooth(value: number): number {
  return 0.5 - Math.sin(Math.asin(1 - 2 * value) / 3);
}

function whenIdle(): Promise<void> {
  return new Promise((resolve) => {
    if ('requestIdleCallback' in globalThis) {
      requestIdleCallback(() => {
        resolve();
      });
    } else {
      setTimeout(resolve, 200);
    }
  });
}
