import type { SpotId } from '@bpaz/contracts';

import { shrink } from '../shared/stage/card-accounts.ts';
import { secondsBetween } from '../shared/stage/clock.ts';
import { stageCover } from '../shared/stage/stage-cover.ts';
import { stageDrawing } from '../shared/stage/stage-drawing.ts';
import { whenIdle } from '../shared/stage/when-idle.ts';
import { isCalm } from '../shared/ui/is-calm.ts';
import { type Attention, followAttention } from './attention.ts';
import { createCamera } from './camera.ts';
import { createCountry } from './country.ts';
import { roomForLight } from './domain/light-room.ts';
import type { Point } from './domain/sheet.ts';
import { buoysOnSheet } from './domain/spots.ts';
import {
  anchorAt,
  type Free,
  gapInSight,
  gapsInSight,
  type Opening,
  type Placement,
  placeSheet,
  type View,
  viewAt,
} from './domain/view.ts';
import { createLightPainter, type LightPainter } from './draw-light.ts';
import type { LinePaper } from './draw-lines.ts';
import { type Page, readPage } from './page.ts';
import { createPool, roundTheCountry, toSheet } from './pool.ts';

const secondsUntilItWanders = 6.5;
/** In pixels per second: slower than this the light is not going anywhere. */
const stillness = 90;
/** From this moment the drawing says enough for the light to come in. */
const lightComesIn = 1750;
/** The map opens over it as a wave, and until it is whole there is drawing at its edges. In milliseconds. */
const untilItIsCovered = 1500;

interface Canvases {
  readonly lines: HTMLCanvasElement;
  readonly light: HTMLCanvasElement;
}

/**
 * Runs the living drawing. Returns how to stop it. `onLost` is called when the browser has taken its card away, and with
 * it all that was drawn: it has to begin again, on canvases that are new.
 */
export function runBlueprint(
  { lines, light: lightCanvas }: Canvases,
  onLost: () => void,
): () => void {
  const abort = new AbortController();
  const { signal } = abort;
  const calm = isCalm();
  const linePaper = lines.getContext('2d');
  if (!linePaper) return () => {};
  const lightPainter = createLightPainter(lightCanvas);

  const country = createCountry(calm, signal, (image) => lightPainter?.forget(image));
  const camera = createCamera(calm);
  const pool = createPool(calm);
  const attention = followAttention(signal);
  const cursor = { x: 0, y: 0, at: Number.NEGATIVE_INFINITY };
  let paper = resize(lines, linePaper, lightPainter);
  let page = readPage();
  let drawn: { view: View; free: Free } | null = null;
  let prepared: SpotId | null = null;
  let lightWas: Point = { x: 0, y: 0 };
  let startedAt = Number.POSITIVE_INFINITY;
  let isLightReady = false;
  let frame = 0;
  let before = 0;
  let isPutAway = false;
  let resting = 0;

  const stage = lines.parentElement;
  /** With the map on top nobody sees it, and what it takes is what the map needs: on a phone, eighty megabytes. */
  const rest = (): void => {
    isPutAway = true;
    if (stage) stage.hidden = true;
    shrink(lines);
    lightPainter?.rest();
    country.rest();
  };
  /** The map goes: it has to be here in this same turn, or there would be a page with nothing behind. */
  const wake = (): void => {
    clearTimeout(resting);
    if (!isPutAway) return;
    isPutAway = false;
    if (stage) stage.hidden = false;
    paper = resize(lines, linePaper, lightPainter);
    drawAgain();
  };

  const tick = (now: number): void => {
    frame = requestAnimationFrame(tick);
    if (stageCover.isCovered || document.hidden) {
      before = now;
      return;
    }
    const elapsed = secondsBetween(before, now);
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
    const placement = placeSheet(paper.width, paper.height, view, free);
    stageDrawing.place(placement, lines.parentElement);
    country.bringInSight(placement, paper.width, page.margin);
    const moved = view !== drawn?.view || !isSameRoom(free, drawn.free);
    if (moved) veil(lines, view, free.gaps);
    country.draw(paper, placement, now, moved);
    drawn = { view, free };
    if (now - startedAt > lightComesIn || calm)
      shine(now, elapsed, placement, attended, free, view);
  };

  const shine = (
    now: number,
    elapsed: number,
    placement: Placement,
    attended: Attention | null,
    { gap, gaps }: Free,
    view: View,
  ): void => {
    if (!lightPainter) return;
    const { width, height } = paper;
    // On a phone the paper takes the whole width, and there is nobody to see the light
    if (page.paper && page.paper.width > width * 0.86) return;
    if (attended && isLightReady && attended.spot.id !== prepared) {
      prepared = attended.spot.id;
      // As close as the drawing is going to get to it
      const closest = (placement.scale / view.zoom) * attended.spot.zoom * paper.density;
      country.prepare(attended.spot, closest);
    }
    const paperEnds = page.paper?.right ?? 0;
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
        // In the page of the articles it does not leave the sea, which is where they are
        walk: page.milestones[0]?.view === 'offing' ? buoysOnSheet : roundTheCountry,
        width,
        height,
        proportion: page.proportion,
        room: roomForLight(view, {
          width,
          height,
          paperEnds,
          listEnds: page.room?.getBoundingClientRect().top ?? 0,
          opening: gap,
          countryStarts: placement.y,
          covered: coveredBy(page),
          margin: page.margin,
          proportion: page.proportion,
        }),
      },
    );
    const { pool: centre, radius } = light;
    const pace =
      Math.hypot(centre.x - lightWas.x, centre.y - lightWas.y) / Math.max(elapsed, 0.001);
    lightWas = centre;
    const pictures = isLightReady
      ? country.picturesFor({
          spot: attended?.spot ?? null,
          centre: toSheet(centre, placement),
          radius: radius / placement.scale,
          density: placement.scale * paper.density,
          isStill: pace < stillness && pool.strength > 0.5,
        })
      : [];
    lightPainter.draw({
      light,
      placement,
      pictures,
      strength: pool.strength,
      seconds: now / 1000,
      from: paperEnds,
      openings: page.gaps.length > 0 ? gaps : null,
    });
  };

  const onPointer = (event: PointerEvent): void => {
    // A finger is also moving the page: only touching guides the light
    if (event.pointerType !== 'mouse' && event.type !== 'pointerdown') return;
    Object.assign(cursor, { x: event.clientX, y: event.clientY, at: performance.now() });
  };
  /** A canvas with a new size is empty, and nobody has to see it like that. */
  function drawAgain(): void {
    drawn = null;
    if (frame === 0) return;
    cancelAnimationFrame(frame);
    tick(performance.now());
  }
  const measure = (): void => {
    page = readPage();
    if (isPutAway || isAsBig(lines, paper)) return;
    paper = resize(lines, linePaper, lightPainter);
    drawAgain();
  };
  const repaint = (): void => {
    paper = { ...paper, ink: inkColour() };
    lightPainter?.dress();
    drawn = null;
  };

  addEventListener('pointermove', onPointer, { passive: true, signal });
  addEventListener('pointerdown', onPointer, { passive: true, signal });
  addEventListener('resize', measure, { signal });
  lightCanvas.addEventListener('webglcontextlost', onLost, { signal });
  const stopHiding = stageCover.subscribe(() => {
    if (stageCover.isCovered) resting = window.setTimeout(rest, untilItIsCovered);
    else wake();
  });
  if (stageCover.isCovered) rest();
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
    stopHiding();
    clearTimeout(resting);
    rest();
    if (stage) stage.hidden = false;
  };
}

const densityNow = () => Math.min(2, devicePixelRatio || 1);

function isAsBig(lines: HTMLCanvasElement, { width, height, density }: LinePaper): boolean {
  return lines.clientWidth === width && lines.clientHeight === height && densityNow() === density;
}

function resize(
  lines: HTMLCanvasElement,
  context: CanvasRenderingContext2D,
  light: LightPainter | null,
): LinePaper {
  const width = lines.clientWidth;
  const height = lines.clientHeight;
  const density = densityNow();
  lines.width = Math.round(width * density);
  lines.height = Math.round(height * density);
  light?.resize(width, height, density);
  return { context, width, height, density, ink: inkColour() };
}

function inkColour(): string {
  return getComputedStyle(document.documentElement).getPropertyValue('--ink').trim();
}

/** What the page leaves free right now, on the screen. Both move while the visitor scrolls. */
function freeNow({ gaps, milestones, room }: Page, view: View): Free {
  const [first] = gaps;
  const box = view.room > 0 ? room?.getBoundingClientRect() : null;
  return {
    opening: first
      ? { ...first, centre: anchorAt(milestones, scrollY + innerHeight / 2) - scrollY }
      : null,
    gap: gapInSight(gaps, scrollY, innerHeight),
    gaps: gapsInSight(gaps, scrollY, innerHeight).slice(0, 2),
    room:
      box && box.width > 0 ? { x: box.left + box.width / 2, y: box.top + box.height / 2 } : null,
  };
}

/** As far as what is wide goes, while it is on the screen. */
function coveredBy({ wide }: Page): number {
  const box = wide?.getBoundingClientRect();
  return box && box.top < innerHeight * 0.86 && box.bottom > innerHeight * 0.1 ? box.right : 0;
}

function isSameRoom(one: Free, other: Free): boolean {
  return (
    one.opening?.centre === other.opening?.centre &&
    one.gaps.length === other.gaps.length &&
    one.gaps.every(({ centre }, index) => centre === other.gaps[index]?.centre) &&
    one.room?.x === other.room?.x &&
    one.room?.y === other.room?.y
  );
}

/** Paper comes back on the side where the text goes. The style sheet turns this into a mask. */
function veil(canvas: HTMLCanvasElement, view: View, openings: readonly Opening[]): void {
  const { style } = canvas.parentElement ?? canvas;
  style.setProperty('--veil-start', view.veilStart.toFixed(3));
  style.setProperty('--veil-end', view.veilEnd.toFixed(3));
  style.setProperty('--alone', view.alone.toFixed(3));
  // All the gaps that are on the screen are open, or one of them would go dark when the next one gets nearer
  for (const [index, name] of ['window', 'other'].entries()) {
    const { centre, height } = openings[index] ?? { centre: -200, height: 0 };
    style.setProperty(`--${name}-centre`, `${centre.toFixed(1)}px`);
    style.setProperty(`--${name}-half`, `${(height / 2).toFixed(1)}px`);
  }
}
