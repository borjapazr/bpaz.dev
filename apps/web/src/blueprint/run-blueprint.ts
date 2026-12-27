import type { SpotId } from '@bpaz/contracts';

import { stageCover } from '../shared/stage/stage-cover.ts';
import { stageDrawing } from '../shared/stage/stage-drawing.ts';
import { type Attention, followAttention } from './attention.ts';
import { createCamera } from './camera.ts';
import { createCountry } from './country.ts';
import {
  type Free,
  type Opening,
  type Placement,
  placeSheet,
  type View,
  viewAt,
} from './domain/view.ts';
import { drawLight } from './draw-light.ts';
import type { LinePaper } from './draw-lines.ts';
import { type Page, readPage } from './page.ts';
import { createPool } from './pool.ts';

const secondsUntilItWanders = 6.5;
/** From this moment the drawing says enough for the light to come in. */
const lightComesIn = 1750;

interface Canvases {
  readonly lines: HTMLCanvasElement;
  readonly light: HTMLCanvasElement;
}

/** Runs the living drawing. Returns how to stop it. */
export function runBlueprint({ lines, light: lightCanvas }: Canvases): () => void {
  const abort = new AbortController();
  const { signal } = abort;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const linePaper = lines.getContext('2d');
  const lightPaper = lightCanvas.getContext('2d');
  if (!linePaper || !lightPaper) return () => {};

  const country = createCountry(calm, signal);
  const camera = createCamera(calm);
  const pool = createPool(calm);
  const attention = followAttention(signal);
  const cursor = { x: 0, y: 0, at: Number.NEGATIVE_INFINITY };
  let papers = resize(lines, lightCanvas, linePaper, lightPaper);
  let page = readPage();
  let drawn: { view: View; free: Free } | null = null;
  let prepared: SpotId | null = null;
  let startedAt = Number.POSITIVE_INFINITY;
  let isLightReady = false;
  let frame = 0;
  let before = 0;

  const tick = (now: number): void => {
    frame = requestAnimationFrame(tick);
    if (stageCover.isCovered || document.hidden) {
      before = now;
      return;
    }
    const elapsed = Math.min(0.1, (now - before) / 1000);
    before = now;
    const attended = attention.now(now, page);
    const spot = attended?.moves ? attended.spot : null;
    const view = camera.look(
      now,
      elapsed,
      viewAt(page.milestones, scrollY + innerHeight / 2),
      spot,
    );
    const free = freeNow(page, view);
    const placement = placeSheet(papers.lines.width, papers.lines.height, view, free);
    stageDrawing.place(placement, lines.parentElement);
    country.bringInSight(placement, papers.lines.width);
    const moved = view !== drawn?.view || !isSameRoom(free, drawn.free);
    if (moved) veil(lines, view, free.opening);
    country.draw(papers.lines, placement, now, moved);
    drawn = { view, free };
    if (now - startedAt > lightComesIn || calm)
      shine(now, elapsed, placement, attended, free, view);
  };

  const shine = (
    now: number,
    elapsed: number,
    placement: Placement,
    attended: Attention | null,
    { opening }: Free,
    view: View,
  ): void => {
    const { width, height } = papers.light;
    // On a phone the paper takes the whole width, and there is nobody to see the light
    if (page.paper && page.paper.width > width * 0.86) return;
    if (attended && isLightReady && attended.spot.id !== prepared) {
      prepared = attended.spot.id;
      country.prepare(attended.spot);
    }
    // Over the paper there is nothing to light, and the cursor may have been there since before
    const isOnPaper = page.paper && cursor.x > page.paper.left && cursor.x < page.paper.right;
    const isResting = (now - cursor.at) / 1000 > secondsUntilItWanders;
    const isGuided = !attended?.isPointed && !isOnPaper && !isResting;
    const light = pool.move(
      now,
      elapsed,
      { cursor: isGuided ? cursor : null, spot: attended?.spot.at ?? null },
      {
        placement,
        width,
        height,
        from: Math.max(width * 0.12, page.paper ? page.paper.right + 120 : 0),
        band:
          opening && view.window > 0.5 ? opening : { centre: height * 0.45, height: height * 0.7 },
      },
    );
    const pictures = isLightReady ? country.picturesFor(attended?.spot ?? null) : [];
    const paperEnds = page.paper?.right ?? 0;
    drawLight(papers.light, light, placement, pictures, pool.strength, now / 1000, paperEnds);
  };

  const onPointer = (event: PointerEvent): void => {
    // A finger is also moving the page: only touching guides the light
    if (event.pointerType !== 'mouse' && event.type !== 'pointerdown') return;
    Object.assign(cursor, { x: event.clientX, y: event.clientY, at: performance.now() });
  };
  const measure = (): void => {
    papers = resize(lines, lightCanvas, linePaper, lightPaper);
    page = readPage();
    drawn = null;
  };
  const repaint = (): void => {
    papers = { lines: { ...papers.lines, ink: inkColour() }, light: papers.light };
    drawn = null;
  };

  addEventListener('pointermove', onPointer, { passive: true, signal });
  addEventListener('pointerdown', onPointer, { passive: true, signal });
  addEventListener('resize', measure, { signal });
  // A new page brings new sections and a new height
  const pages = new ResizeObserver(measure);
  pages.observe(document.body);
  const theme = new MutationObserver(repaint);
  theme.observe(document.documentElement, { attributeFilter: ['data-theme'] });

  void (async () => {
    await country.bring('home');
    if (signal.aborted) return;
    startedAt = performance.now();
    before = startedAt;
    frame = requestAnimationFrame(tick);
    await whenIdle();
    isLightReady = true;
  })();

  return () => {
    abort.abort();
    cancelAnimationFrame(frame);
    pages.disconnect();
    theme.disconnect();
    country.drop();
  };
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

/** What the page leaves free right now, on the screen. Both move while the visitor scrolls. */
function freeNow({ gap, room }: Page, view: View): Free {
  const box = view.room > 0 ? room?.getBoundingClientRect() : null;
  return {
    opening: view.window > 0 && gap ? { ...gap, centre: gap.centre - scrollY } : null,
    room:
      box && box.width > 0 ? { x: box.left + box.width / 2, y: box.top + box.height / 2 } : null,
  };
}

function isSameRoom(one: Free, other: Free): boolean {
  return (
    one.opening?.centre === other.opening?.centre &&
    one.room?.x === other.room?.x &&
    one.room?.y === other.room?.y
  );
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
