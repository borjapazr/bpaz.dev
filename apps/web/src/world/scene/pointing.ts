import { type PlaceId, placeIds } from '@bpaz/contracts';
import { type Camera, Vector3 } from 'three';

import type { Point3 } from '../domain/camera.ts';
import type { HeightMap } from '../domain/height-map.ts';
import { mainSpot, type Spot, spotAt } from '../domain/nearest-place.ts';
import type { Halo } from './halo.ts';

/** The name of a place, and where it goes on the screen. */
export interface PlateOnScreen {
  readonly place: PlaceId;
  readonly x: number;
  readonly y: number;
}

interface Options {
  readonly canvas: HTMLCanvasElement;
  readonly camera: Camera;
  readonly halo: Halo;
  readonly tops: HeightMap;
  /** Whether a place may introduce itself: nobody is doing anything, and there is no card. */
  readonly isQuiet: () => boolean;
  /** Pixels of the canvas that nothing covers. */
  readonly free: () => { readonly right: number; readonly bottom: number };
  readonly onPlate: (plate: PlateOnScreen | null) => void;
}

export interface Pointing {
  /** What is under a point of the canvas. */
  find(x: number, y: number): Spot | null;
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
  camera,
  halo,
  tops,
  isQuiet,
  free,
  onPlate,
}: Options): Pointing {
  const abort = new AbortController();
  const eye = new Vector3();
  const point = new Vector3();
  let mouse: { x: number; y: number } | null = null;
  let pointed: Spot | null = null;
  let hinted: Spot | null = null;
  let sinceLooked = 0;
  let waiting: number = patience.first;
  const recent: PlaceId[] = [];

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

  function find(x: number, y: number): Spot | null {
    eye.setFromMatrixPosition(camera.matrixWorld);
    point
      .set((x / canvas.clientWidth) * 2 - 1, 1 - (y / canvas.clientHeight) * 2, 0.5)
      .unproject(camera)
      .sub(eye)
      .normalize();
    const hit = tops.hit(eye, point);
    return hit && spotAt(hit.x, hit.z);
  }

  const topOf = ({ x, z }: Spot): Point3 => ({ x, y: tops.at(x, z) + 1, z });

  function onScreen(spot: Spot) {
    const { x, y, z } = topOf(spot);
    point.set(x, y, z).project(camera);
    return {
      x: (point.x * 0.5 + 0.5) * canvas.clientWidth,
      y: (0.5 - point.y * 0.5) * canvas.clientHeight,
      isAhead: point.z < 1,
    };
  }

  /** On the screen, with nothing over it, and not behind something higher. */
  function isSeen(spot: Spot): boolean {
    const { x, y, isAhead } = onScreen(spot);
    const { right, bottom } = free();
    if (!isAhead || x < 90 || x > right - 90 || y < 110 || y > bottom - 40) return false;
    const top = topOf(spot);
    eye.setFromMatrixPosition(camera.matrixWorld);
    point.set(top.x, top.y, top.z).sub(eye);
    const away = point.length();
    const hit = tops.hit(eye, point.normalize());
    if (!hit) return true;
    return Math.hypot(hit.x - eye.x, hit.y - eye.y, hit.z - eye.z) > away - spot.reach;
  }

  function choose(): Spot | null {
    const seen = placeIds
      .filter((id) => !recent.includes(id))
      .map(mainSpot)
      .filter(isSeen);
    const chosen = seen[Math.floor(Math.random() * seen.length)] ?? null;
    if (chosen) {
      recent.push(chosen.place);
      if (recent.length > 6) recent.shift();
    }
    return chosen;
  }

  return {
    find,
    disturb() {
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
      const shown = pointed ?? hinted;
      halo.show(shown);
      if (!shown) {
        onPlate(null);
        return;
      }
      const { x, y } = onScreen(shown);
      onPlate({ place: shown.place, x, y });
    },
    stop() {
      abort.abort();
      onPlate(null);
    },
  };
}
