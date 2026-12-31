import type { CameraView } from '@bpaz/map-data';
import type { PerspectiveCamera, WebGLRenderer } from 'three';

import { proportion } from '../../../shared/stage/proportion.ts';
import { type Goal, viewFor } from '../../domain/goal.ts';
import { type Over, overTheScreen } from '../../over-the-screen.ts';
import type { Cover } from '../world.ts';

interface Point {
  readonly x: number;
  readonly y: number;
}

/** What is seen of the map on the page: how big it is, what covers it, and where what matters goes. */
export interface Frame {
  /**
   * How big the canvas is on the page, and how much of its height is on the screen. It is asked several times in each
   * drawing, and each time that somebody asks a page for a size it has to work out first where everything is.
   */
  readonly size: { readonly width: number; readonly height: number; readonly screen: number };
  /** What of it is over and under the screen of the browser. What is framed is framed in the screen. */
  readonly over: Over;
  /** What something else covers, on each side of all the map. */
  readonly covered: Cover;
  /** How much bigger than on a laptop the instruments are: with the screen. */
  readonly bigger: number;
  /** The page has another size, and the canvas not yet. */
  readonly isOld: boolean;
  /** A phone that stands up. */
  readonly isTall: () => boolean;
  /** Where that is looked at from, on this screen and with this card. */
  readonly sightOf: (what: Goal | undefined) => CameraView;
  /** The middle of what nothing covers. */
  readonly middle: () => Point;
  /** How far it is from the middle of the screen. */
  readonly offset: () => Point;
  /** The canvas gets the size that it has on the page, with so many dots for each one of it. */
  fit(sharpness: number): void;
  /** Something else covers it now. The page says it of its screen, and here it is of all the map. */
  cover(next: Cover): void;
  stop(): void;
}

interface Options {
  readonly canvas: HTMLCanvasElement;
  readonly renderer: WebGLRenderer;
  readonly camera: PerspectiveCamera;
  /** What matters has gone to another place of the screen. */
  readonly onCentre: () => void;
  readonly onResize: () => void;
}

export function createFrame({ canvas, renderer, camera, onCentre, onResize }: Options): Frame {
  let over = overTheScreen();
  const size = { width: canvas.clientWidth, height: canvas.clientHeight, screen: 1 };
  size.screen = size.height - over.above - over.below;
  let covered: Cover = { top: over.above, right: 0, bottom: over.below, beside: 0 };
  let bigger = 1;
  let isOld = false;

  const isTall = () => size.screen > size.width && size.width <= 760;
  const offset = () => ({
    x: covered.right / 2,
    y: (covered.bottom - over.below - (covered.top - over.above)) / 2,
  });
  /** What matters goes in the middle of what nothing covers. */
  function centre(): void {
    const { width, height, screen } = size;
    const { x, y } = offset();
    // The picture is the one of the screen, and it goes on over it and under it
    camera.setViewOffset(width, screen, x, y - over.above, width, height);
    onCentre();
  }

  const watch = new ResizeObserver(() => {
    isOld = true;
    onResize();
  });
  watch.observe(canvas);

  return {
    size,
    get over() {
      return over;
    },
    get covered() {
      return covered;
    },
    get bigger() {
      return bigger;
    },
    get isOld() {
      return isOld;
    },
    isTall,
    sightOf: (what) =>
      viewFor(what, { isTall: isTall(), aspect: (size.width - covered.right) / size.screen }),
    middle: () => ({
      x: (size.width - covered.right) / 2,
      y: (size.height - covered.bottom + covered.top) / 2,
    }),
    offset,
    // Once for each change: every time that a canvas gets a size, the card makes room for all of its picture again
    fit(sharpness) {
      isOld = false;
      bigger = proportion();
      size.width = canvas.clientWidth;
      size.height = canvas.clientHeight;
      if (size.width === 0 || size.height === 0) return;
      const before = over;
      over = overTheScreen();
      size.screen = size.height - over.above - over.below;
      covered = {
        ...covered,
        top: covered.top - before.above + over.above,
        bottom: covered.bottom - before.below + over.below,
      };
      // In whole dots. With a part of one, three.js would make a canvas of one size and draw on it as if it had another
      const whole = (side: number) => (Math.floor(side * sharpness) + 0.01) / sharpness;
      renderer.setDrawingBufferSize(whole(size.width), whole(size.height), sharpness);
      camera.aspect = size.width / size.screen;
      centre();
    },
    cover(next) {
      covered = { ...next, top: next.top + over.above, bottom: next.bottom + over.below };
      centre();
    },
    stop() {
      watch.disconnect();
    },
  };
}
