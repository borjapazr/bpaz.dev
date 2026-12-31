import type { CameraView } from '@bpaz/map-data';
import {
  DataTexture,
  type Group,
  LinearFilter,
  type PerspectiveCamera,
  type Scene,
  Sprite,
  SpriteMaterial,
  Vector3,
} from 'three';

import { cameraPosition } from '../domain/camera.ts';
import { type BuilderPose, posesAt } from '../domain/entrance/builder-paths.ts';
import {
  type FlyingLetter,
  type LetterRoom,
  lettersAt,
} from '../domain/entrance/flying-letters.ts';
import {
  mixWindows,
  offTheSheet,
  pushIn,
  type ScreenSize,
  type SheetPlacement,
  viewDuring,
  type Window,
  windowOfCamera,
  windowOfSheet,
} from '../domain/entrance/sheet-camera.ts';
import { drawTimeMap } from '../domain/entrance/time-map.ts';
import { createClock, lightReach, moments, smoothstep } from '../domain/entrance/timeline.ts';
import type { LayerFile } from '../layers.ts';
import type { Over } from '../over-the-screen.ts';
import { forgetTimes, timeLayer } from './land/land-pieces.ts';
import { finished, reveal } from './materials/reveal.ts';
import { lightOverPage } from './sky/light-over-page.ts';
import { createTurns } from './turns.ts';

/** The lamp of the lighthouse. */
const lantern = { x: -54.6, y: 11.48, z: 8.9 } as const;
/** The same lamp, on the sheet of the drawing. */
const lanternOnSheet = { x: 837, y: 496 } as const;

/** The drawing that is behind the map, for the map to fall exactly on it. */
export interface Drawing {
  readonly placement: SheetPlacement | null;
  /** Brings it closer, around a point of the screen, and lets it go. */
  move(closer: number, around: { x: number; y: number }, opacity: number): void;
}

interface Options {
  readonly scene: Scene;
  readonly camera: PerspectiveCamera;
  readonly drawing: Drawing;
  readonly screen: () => ScreenSize;
  /** What is seen of the map over the screen and under it. */
  readonly over: () => Over;
  readonly isTall: () => boolean;
  /** Where the camera has to end, and what will cover the map by then. */
  readonly goal: () => CameraView;
  readonly offset: () => { readonly x: number; readonly y: number };
  readonly isHere: (layer: LayerFile) => boolean;
  /** The title of the page, if the visitor comes from one. */
  readonly letters: readonly LetterRoom[];
  readonly onBuilders: (poses: readonly BuilderPose[], letters: readonly FlyingLetter[]) => void;
}

export interface Entrance {
  readonly isOver: boolean;
  /** The lighthouse is on, and its light brings the hour that it really is. */
  readonly isLit: boolean;
  /** How much of its light the lighthouse gives, from none to all. */
  readonly lamp: number;
  /** Says when each thing of a layer lands. Before it is in the scene. */
  prepare(layer: Group): Promise<void>;
  /** Moves everything on and leaves the camera where it has to be. */
  advance(elapsed: number): void;
  skip(): void;
  /** Leaves the world as if nothing had happened. */
  finish(): void;
}

/** A soft round light, brighter in the middle. */
function createGlow(): Sprite {
  const size = 64;
  const data = new Uint8Array(size * size * 4);
  for (let index = 0; index < size * size; index++) {
    const x = ((index % size) + 0.5) / size - 0.5;
    const y = (Math.floor(index / size) + 0.5) / size - 0.5;
    const light = Math.max(0, 1 - Math.hypot(x, y) * 2) ** 2.4 * 255;
    data.set([light, light * 0.86, light * 0.56, 255], index * 4);
  }
  const picture = new DataTexture(data, size, size);
  picture.magFilter = LinearFilter;
  picture.minFilter = LinearFilter;
  picture.needsUpdate = true;
  const glow = new Sprite(
    new SpriteMaterial({
      map: picture,
      depthTest: false,
      ...lightOverPage,
    }),
  );
  glow.position.set(lantern.x, lantern.y, lantern.z);
  glow.renderOrder = 9;
  return glow;
}

/**
 * The entrance: five agents build Galicia on top of the drawing that was behind the page, and the
 * lighthouse brings the rest with its light. The ground never moves.
 */
export function createEntrance({
  scene,
  camera,
  drawing,
  screen,
  over,
  isTall,
  goal,
  offset,
  isHere,
  letters,
  onBuilders,
}: Options): Entrance {
  let isFinished = false;
  /** When each corner of the map gets its colour. Nothing is in the scene before it is known. */
  const known = (async () => {
    const rows = drawTimeMap();
    const turn = createTurns();
    for (;;) {
      const row = rows.next();
      if (row.done) {
        if (!isFinished) reveal.read(row.value);
        return row.value;
      }
      // A few rows at a time: that is the point
      // oxlint-disable-next-line no-await-in-loop, react-doctor/async-await-in-loop
      await turn();
    }
  })();
  const layers: Group[] = [];
  const glow = createGlow();
  const clock = createClock(isHere);
  const point = new Vector3();
  scene.add(glow);

  function windowNow(now: number): Window {
    const size = screen();
    const ordinary = windowOfCamera(camera.fov, size, offset());
    const { placement } = drawing;
    if (!placement) return ordinary;
    const closer = pushIn(now);
    const around = {
      x: placement.x + lanternOnSheet.x * placement.scale,
      y: placement.y + lanternOnSheet.y * placement.scale,
    };
    // The lines cannot turn, so they go before the camera does
    drawing.move(
      closer,
      around,
      1 - smoothstep(moments.leavesTheSheet - 0.35, moments.leavesTheSheet + 0.1, now),
    );
    const scale = placement.scale * closer;
    const onSheet = windowOfSheet(
      {
        scale,
        x: around.x - lanternOnSheet.x * scale,
        y: around.y - lanternOnSheet.y * scale,
      },
      size,
    );
    return mixWindows(onSheet, ordinary, offTheSheet(now));
  }

  function look(now: number): void {
    const view = viewDuring(now, goal(), isTall());
    const { x, y, z } = cameraPosition(view);
    camera.position.set(x, y, z);
    camera.lookAt(view.x, view.y, view.z);
    const { left, right, top, bottom } = windowNow(now);
    const { above, below } = over();
    const pixel = (top - bottom) / screen().height;
    const { near, far } = camera;
    camera.projectionMatrix.makePerspective(
      left * near,
      right * near,
      (top + above * pixel) * near,
      (bottom - below * pixel) * near,
      near,
      far,
    );
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld(true);
  }

  function project(x: number, y: number, z: number) {
    const { width, height } = screen();
    const { above, below } = over();
    point.set(x, y, z).project(camera);
    return {
      x: (point.x * 0.5 + 0.5) * width,
      y: (-point.y * 0.5 + 0.5) * (above + height + below) - above,
    };
  }

  function show(now: number): void {
    reveal.set(now, lightReach(now));
    const { width, height } = screen();
    // They come out of the page: from both sides, at the height of its text
    const entries = [0.18, 0.86, 0.3, 0.72, 0.08].map((side, index) => ({
      x: width * side,
      y: height * (0.42 + (index % 3) * 0.14),
    }));
    onBuilders(posesAt(now, project, lantern, entries), lettersAt(now, project, letters));
    const light =
      smoothstep(moments.ignite - 0.12, moments.ignite + 0.1, now) *
      Math.exp(-Math.max(0, now - moments.ignite - 0.1) * 1.9);
    glow.visible = light > 0.01;
    glow.material.color.setScalar(light * 0.8);
    glow.scale.setScalar(4 + light * 7);
  }

  look(clock.now);
  show(clock.now);

  return {
    get isOver() {
      return clock.now >= moments.end;
    },
    get isLit() {
      return clock.now >= moments.ignite;
    },
    get lamp() {
      return smoothstep(moments.ignite, moments.ignite + 1.4, clock.now);
    },
    async prepare(layer) {
      await timeLayer(layer, await known);
      // Whoever was in a hurry did not wait for this one
      if (isFinished) forgetTimes(layer);
      else layers.push(layer);
    },
    advance(elapsed) {
      clock.advance(elapsed);
      look(clock.now);
      show(clock.now);
    },
    skip() {
      clock.hurry();
    },
    finish() {
      isFinished = true;
      reveal.set(finished, 0);
      reveal.dispose();
      onBuilders([], []);
      drawing.move(1, { x: 0, y: 0 }, 1);
      for (const layer of layers) forgetTimes(layer);
      scene.remove(glow);
      glow.material.map?.dispose();
      glow.material.dispose();
      camera.updateProjectionMatrix();
    },
  };
}
