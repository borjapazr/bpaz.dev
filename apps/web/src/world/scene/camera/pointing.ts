import { placeIds } from '@bpaz/contracts';
import { type Camera, Vector3 } from 'three';

import type { Point3 } from '../../domain/camera.ts';
import type { HeightMap } from '../../domain/height-map.ts';
import type { Buoy } from '../../domain/life/buoys.ts';
import {
  type Door,
  isSeenAround,
  mainSpot,
  type Round,
  type Spot,
  spotAt,
} from '../../domain/nearest-place.ts';
import type { Halo } from './halo.ts';

export interface AfloatSpot extends Round {
  readonly buoy: Buoy;
}

/** What can be pressed: a place of the map, a buoy with its article or a stone that leads elsewhere. */
export type Target = Spot | AfloatSpot | Door;

/** Something to play with. It has no name and no light: whoever finds it, finds it. */
export interface Secret {
  touch(): void;
}

/** The name of what is lit up, and where it goes on the screen. */
export interface PlateOnScreen {
  readonly target: Target;
  readonly x: number;
  readonly y: number;
  /** Where the card begins, or the screen ends. */
  readonly end: number;
}

interface Options {
  readonly canvas: HTMLCanvasElement;
  /** How big it is on the page, always the one of now. */
  readonly size: { readonly width: number; readonly height: number };
  readonly camera: Camera;
  readonly halo: Halo;
  readonly tops: HeightMap;
  /** None until they are on the water. */
  readonly buoys: () => readonly Buoy[];
  readonly toys: (eye: Point3, way: Point3) => (() => void) | null;
  /** Whether a place may introduce itself: nobody is doing anything, and there is no card. */
  readonly isQuiet: () => boolean;
  /** Pixels of the canvas that nothing covers. */
  readonly free: () => {
    /** Where the screen of the browser begins. The page counts from there. */
    readonly top: number;
    readonly right: number;
    readonly bottom: number;
    /** The compass and the clock, which hang from the top. */
    readonly controls: { readonly left: number; readonly right: number; readonly bottom: number };
  };
  readonly onPlate: (plate: PlateOnScreen | null) => void;
}

export interface Pointing {
  /** What is under a point of the canvas. */
  find(x: number, y: number): Target | Secret | null;
  update(elapsed: number): void;
  /** Something has moved: whoever was introducing themselves goes. */
  disturb(): void;
  stop(): void;
}

const patience = { first: 3.2, between: 3.4, shown: 2.7 } as const;
/** How often what is under the mouse is looked for. */
const every = 0.05;

/** Pointing at a place lights it up and says its name. When nobody does, now and then one does it alone. */
export function createPointing({
  canvas,
  size,
  camera,
  halo,
  tops,
  buoys,
  toys,
  isQuiet,
  free,
  onPlate,
}: Options): Pointing {
  const abort = new AbortController();
  const eye = new Vector3();
  const point = new Vector3();
  let mouse: { x: number; y: number } | null = null;
  let pointed: Target | Secret | null = null;
  let hinted: Target | null = null;
  let sinceLooked = 0;
  let waiting: number = patience.first;
  const recent: string[] = [];
  const afloat = new Map<Buoy, AfloatSpot>();

  const { signal } = abort;
  canvas.addEventListener(
    'pointermove',
    ({ pointerType, buttons, offsetX, offsetY }) => {
      mouse = pointerType === 'mouse' && buttons === 0 ? { x: offsetX, y: offsetY } : null;
    },
    { signal, passive: true },
  );
  canvas.addEventListener(
    'pointerleave',
    () => {
      mouse = null;
    },
    { signal },
  );

  const spotOf = (buoy: Buoy): AfloatSpot => {
    // Always the same one, or it would be lit up again at every step
    const known = afloat.get(buoy) ?? { buoy, x: buoy.x, z: buoy.z, reach: 2.1 };
    afloat.set(buoy, known);
    return known;
  };

  /** A buoy is thin and there is nothing under it: it is looked for on the screen. */
  function findBuoy(x: number, y: number): AfloatSpot | null {
    for (const buoy of buoys()) {
      const spot = spotOf(buoy);
      const top = onScreen(spot);
      point.set(buoy.x, 0, buoy.z).project(camera);
      const water = (0.5 - point.y * 0.5) * size.height;
      const width = Math.max(13, (water - top.y) * 0.3);
      const isOver = Math.abs(x - top.x) < width && y > top.y - 6 && y < water + 8;
      if (top.isAhead && isOver && isInFront(spot)) return spot;
    }
    return null;
  }

  function find(x: number, y: number): Target | Secret | null {
    const floating = findBuoy(x, y);
    if (floating) return floating;
    eye.setFromMatrixPosition(camera.matrixWorld);
    point
      .set((x / size.width) * 2 - 1, 1 - (y / size.height) * 2, 0.5)
      .unproject(camera)
      .sub(eye)
      .normalize();
    const touch = toys(eye, point);
    if (touch) return { touch };
    const hit = tops.hit(eye, point);
    return hit && spotAt(hit.x, hit.z);
  }

  const topOf = (target: Target): Point3 => ({
    x: target.x,
    y: 'buoy' in target ? 5.3 : tops.at(target.x, target.z) + 1,
    z: target.z,
  });

  function onScreen(spot: Target) {
    const { x, y, z } = topOf(spot);
    point.set(x, y, z).project(camera);
    return {
      x: (point.x * 0.5 + 0.5) * size.width,
      y: (0.5 - point.y * 0.5) * size.height,
      isAhead: point.z < 1,
    };
  }

  /** On the screen, with nothing over it, and not behind something higher. */
  function isSeen(spot: Target): boolean {
    const { x, y, isAhead } = onScreen(spot);
    const { top, right, bottom, controls } = free();
    if (!isAhead || x < 90 || x > right - 90 || y < top + 110 || y > bottom - 40) return false;
    // The name would go under the compass or the clock
    if (y < controls.bottom + 60 && x > controls.left - 90 && x < controls.right + 90) return false;
    return isInFront(spot);
  }

  function isInFront(spot: Target): boolean {
    const top = topOf(spot);
    eye.setFromMatrixPosition(camera.matrixWorld);
    point.set(top.x, top.y, top.z).sub(eye);
    const away = point.length();
    const hit = tops.hit(eye, point.normalize());
    if (!hit) return true;
    return Math.hypot(hit.x - eye.x, hit.y - eye.y, hit.z - eye.z) > away - spot.reach;
  }

  function metresTo(spot: Target): number {
    const { x, y, z } = topOf(spot);
    return eye.setFromMatrixPosition(camera.matrixWorld).distanceTo(point.set(x, y, z));
  }

  const nameOf = (target: Target) => {
    if ('buoy' in target) return `buoy ${target.buoy.article}`;
    return 'network' in target ? target.network : target.place;
  };

  function choose(): Target | null {
    const seen = [...placeIds.map(mainSpot), ...buoys().map(spotOf)]
      .filter((target) => !recent.includes(nameOf(target)))
      .filter(isSeen);
    const chosen = seen[Math.floor(Math.random() * seen.length)] ?? null;
    if (chosen) {
      recent.push(nameOf(chosen));
      if (recent.length > 6) recent.shift();
    }
    return chosen;
  }

  return {
    find,
    disturb() {
      // It is the map that goes by under the mouse, and not the mouse that points. If not, each house on the way
      // lights up and goes out, one after another
      mouse = null;
      pointed = null;
      hinted = null;
      waiting = patience.first;
    },
    update(elapsed) {
      sinceLooked += elapsed;
      if (sinceLooked > every) {
        sinceLooked = 0;
        pointed = mouse && find(mouse.x, mouse.y);
        canvas.style.cursor = pointed ? 'pointer' : '';
      }
      if (pointed || !isQuiet()) {
        hinted = null;
        waiting = patience.between;
      } else {
        waiting -= elapsed;
        if (waiting < 0) {
          hinted = hinted ? null : choose();
          waiting = hinted ? patience.shown : patience.between;
        }
      }
      const shown = pointed && 'touch' in pointed ? null : (pointed ?? hinted);
      halo.show(shown && isSeenAround(shown, metresTo(shown)) ? shown : null);
      if (!shown) {
        onPlate(null);
        return;
      }
      const { x, y } = onScreen(shown);
      const { top, right } = free();
      onPlate({ target: shown, x, y: y - top, end: right });
    },
    stop() {
      abort.abort();
      onPlate(null);
    },
  };
}
