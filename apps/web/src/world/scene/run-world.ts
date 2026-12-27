import type { PlaceId } from '@bpaz/contracts';
import { type CameraView, fieldOfView, overview, placesOnMap, type Views } from '@bpaz/map-data';
import {
  DirectionalLight,
  type Group,
  HemisphereLight,
  PCFShadowMap,
  PerspectiveCamera,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';

import { cameraPosition, flipView, isSameView, lookAt } from '../domain/camera.ts';
import { distanceOf } from '../domain/dial.ts';
import type { BuilderPose } from '../domain/entrance/builder-paths.ts';
import type { FlyingLetter, LetterRoom } from '../domain/entrance/flying-letters.ts';
import { nearestPlace } from '../domain/nearest-place.ts';
import { createPace } from '../domain/pace.ts';
import { type Layer, type LayerFile, layers, layersToStart } from '../layers.ts';
import { createBeam } from './beam.ts';
import { createCopita } from './copita.ts';
import { createEntrance, type Drawing, type Entrance } from './entrance.ts';
import { createHours, type SkyChoice, type SkyNow } from './hours.ts';
import { loadOrSkip, nightMaterials } from './load-layer.ts';
import { createRain } from './rain.ts';
import { createSea } from './sea.ts';
import { createSky } from './sky.ts';
import { createHelm } from './steer.ts';

export type WorldState = 'loading' | 'ready' | 'complete' | 'failed';

interface Options {
  readonly canvas: HTMLCanvasElement;
  readonly place: PlaceId | undefined;
  readonly onState: (state: WorldState) => void;
  readonly onProgress: (percent: number) => void;
  readonly onPlace: (place: PlaceId) => void;
  /** The visitor has taken the map in their hands. */
  readonly onExplore: () => void;
  /** On every drawing in which the camera has moved. Away means not in the general view. */
  readonly onView: (view: CameraView, isAway: boolean) => void;
  /** The hour and the weather of the map, each time they are others. */
  readonly onSky: (now: SkyNow) => void;
  /** Built in front of the visitor, on top of the drawing. Null to find it already there. */
  readonly building: Building | null;
}

/** What the entrance needs from the page. */
export interface Building {
  readonly hour: number;
  readonly drawing: Drawing;
  readonly letters: readonly LetterRoom[];
  readonly onBuilders: (poses: readonly BuilderPose[], letters: readonly FlyingLetter[]) => void;
  readonly onBuilt: () => void;
}

/** Pixels of the canvas that something else covers, on each side. */
export interface Cover {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

/** What the compass can ask for. */
export interface Steering {
  turn(azimuth: number, elevation: number): void;
  faceNorth(): void;
  /** From 0, the whole map, to 1, at the door of a house. */
  zoomTo(zoom: number): void;
  lookAt(x: number, z: number): void;
  /** From the side to straight from above, and back. */
  flip(): void;
}

export interface World {
  readonly steering: Steering;
  /** Another hour or another weather. With null, the ones of Galicia now. */
  chooseSky(choice: Partial<SkyChoice>): void;
  /** Gets to the end of the entrance at once. */
  skip(): void;
  /** To a place. Without one, back to where the visitor was before going to it. */
  goTo(place: PlaceId | undefined): void;
  goToOverview(): void;
  cover(cover: Cover): void;
  stop(): void;
}

const nothing = () => {};
const noWorld: World = {
  steering: {
    turn: nothing,
    faceNorth: nothing,
    zoomTo: nothing,
    lookAt: nothing,
    flip: nothing,
  },
  chooseSky: nothing,
  skip: nothing,
  goTo: nothing,
  goToOverview: nothing,
  cover: nothing,
  stop: nothing,
};

const secondsToLand = 1.3;
const heightOfArrival = 16;

/** Runs the world on a canvas. React only says where to go; everything else happens here. */
export function runWorld({
  canvas,
  place,
  onState,
  onProgress,
  onPlace,
  onExplore,
  onView,
  onSky,
  building,
}: Options): World {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({
      canvas,
      antialias: true,
      // While it is built the page is behind, and has to be seen
      alpha: building !== null,
      powerPreference: 'high-performance',
    });
  } catch {
    onState('failed');
    return noWorld;
  }
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const scene = new Scene();
  const camera = new PerspectiveCamera(fieldOfView, 1, 1, 3000);
  const sun = new DirectionalLight();
  const ambient = new HemisphereLight();
  const isBuilding = building !== null;
  const sky = createSky(isBuilding);
  const sea = createSea(isBuilding);
  const beam = createBeam();
  const rain = createRain();
  sun.castShadow = true;
  sun.shadow.mapSize.set(4096, 4096);
  Object.assign(sun.shadow.camera, {
    left: -112,
    right: 112,
    top: 118,
    bottom: -118,
    near: 10,
    far: 420,
  });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.12;
  sun.target.position.set(18, 0, -4);
  scene.add(sky.mesh, sea.mesh, beam.mesh, rain.lines, sun, sun.target, ambient);
  const hours = createHours({
    scene,
    sun,
    ambient,
    nightMaterials,
    painted: [sky, sea, beam, rain],
    calm,
    onSky,
  });

  const isTall = () => canvas.clientHeight > canvas.clientWidth && canvas.clientWidth <= 760;
  const viewOf = (views: Views) => (isTall() ? views.tall : views.wide);
  const viewFor = (id: PlaceId | undefined) => viewOf(id ? placesOnMap[id] : overview);

  const helm = createHelm({
    canvas,
    start: viewFor(place),
    calm,
    onPress: (x, y) => {
      const found = pressed(x, y);
      if (found) onPlace(found);
    },
    onLeave: onExplore,
  });
  const tell = () => {
    onView(helm.view, !isSameView(helm.view, viewFor(undefined)));
  };
  /** Where the visitor was before going to a place, to bring them back. */
  let before: CameraView | null = null;

  const ray = new Raycaster();
  const solid: Group[] = [];
  let ground: Group | null = null;
  const down = new Vector3(0, -1, 0);
  function heightAt(x: number, z: number): number {
    ray.set(new Vector3(x, 100, z), down);
    return (ground && ray.intersectObject(ground, true)[0]?.point.y) ?? 0;
  }

  function pressed(x: number, y: number): PlaceId | null {
    ray.setFromCamera(
      new Vector2((x / canvas.clientWidth) * 2 - 1, 1 - (y / canvas.clientHeight) * 2),
      camera,
    );
    const [hit] = ray.intersectObjects(solid, true);
    return hit ? nearestPlace(hit.point.x, hit.point.z) : null;
  }

  /** What is only there by day, or by night. */
  const timed: { group: Group; only: Layer['only'] }[] = [];
  let copita: ReturnType<typeof createCopita> | null = null;

  const pace = createPace(Math.min(2, devicePixelRatio || 1));
  let changed = true;
  let shadowsAreOld = true;

  /** What a piece that has just arrived does not know yet: how much light there is. */
  function paint(): void {
    changed = true;
    shadowsAreOld = true;
    hours.repaint();
    const isNight = hours.mood.night > 0.5;
    for (const { group, only } of timed) group.visible = (only === 'night') === isNight;
  }

  let covered: Cover = { top: 0, right: 0, bottom: 0 };
  /** What matters goes in the middle of what nothing covers. */
  function centre(): void {
    const { clientWidth, clientHeight } = canvas;
    camera.setViewOffset(
      clientWidth,
      clientHeight,
      covered.right / 2,
      (covered.bottom - covered.top) / 2,
      clientWidth,
      clientHeight,
    );
    changed = true;
  }

  function resize(): void {
    const { clientWidth, clientHeight } = canvas;
    if (clientWidth === 0 || clientHeight === 0) return;
    renderer.setPixelRatio(pace.sharpness);
    renderer.setSize(clientWidth, clientHeight, false);
    camera.aspect = clientWidth / clientHeight;
    centre();
  }

  const arrived = new Set<LayerFile>();
  let entrance: Entrance | null = building
    ? createEntrance({
        scene,
        camera,
        drawing: building.drawing,
        screen: () => ({ width: canvas.clientWidth, height: canvas.clientHeight }),
        isTall,
        goal: () => viewFor(undefined),
        offset: () => ({ x: covered.right / 2, y: (covered.bottom - covered.top) / 2 }),
        isHere: (layer) => arrived.has(layer),
        letters: building.letters,
        onBuilders: building.onBuilders,
      })
    : null;
  // They build by day or by night, as the page is. The real hour comes with the light
  if (building) hours.choose({ hour: building.hour, weather: 'clear' });
  function finishEntrance(): void {
    hours.choose({ hour: null, weather: null });
    entrance?.finish();
    entrance = null;
    helm.flyTo(viewFor(undefined), true);
    if (copita) copita.group.visible = true;
    changed = true;
    tell();
    building?.onBuilt();
  }

  const landing: { group: Group; seconds: number }[] = [];
  function land(elapsed: number): void {
    for (const piece of landing) {
      piece.seconds += elapsed;
      const left = 1 - Math.min(1, piece.seconds / secondsToLand);
      piece.group.position.y = heightOfArrival * left ** 3;
      piece.group.updateMatrixWorld(true);
    }
    const pieces = landing.length;
    for (let index = landing.length - 1; index >= 0; index--) {
      if ((landing[index]?.seconds ?? 0) >= secondsToLand) landing.splice(index, 1);
    }
    if (landing.length !== pieces) shadowsAreOld = true;
  }

  const lookedAt = new Vector3();
  let isSimple = false;
  let stopped = false;
  let last = performance.now();
  renderer.setAnimationLoop((now) => {
    const passed = (now - last) / 1000;
    last = now;
    // After a pause things go on from where they were. A machine that cannot keep up jumps instead
    const elapsed = Math.min(pace.overwhelmed ? 2 : 0.1, passed);
    if (pace.overwhelmed && !isSimple) {
      isSimple = true;
      sky.simplify();
    }
    const light = hours.update(elapsed);
    if (light.changed) {
      changed = true;
      const isNight = hours.mood.night > 0.5;
      for (const { group, only } of timed) group.visible = (only === 'night') === isNight;
    }
    if (light.shadows) shadowsAreOld = true;
    if (entrance) {
      // A stall must not be a jump. And whoever cannot see it step by step is taken to the end
      if (pace.overwhelmed && complete) finishEntrance();
      else {
        entrance.advance(Math.min(0.05, passed));
        if (entrance.isLit) hours.choose({ hour: null, weather: null });
        if (entrance.isOver) finishEntrance();
      }
      changed = true;
    } else if (helm.update(elapsed)) {
      changed = true;
      tell();
    }
    if (landing.length > 0) {
      land(elapsed);
      changed = true;
    }
    if (!pace.shouldDraw(passed, { loading: !complete, changed })) return;
    changed = false;
    if (renderer.getPixelRatio() !== pace.sharpness) resize();
    if (!entrance) {
      const { view } = helm;
      const { x, y, z } = cameraPosition(view);
      camera.position.set(x, y, z);
      camera.lookAt(view.x, view.y, view.z);
    }
    sky.mesh.position.copy(camera.position);
    if (!calm) {
      const seconds = now / 1000;
      sky.move(seconds);
      beam.move(seconds);
      rain.move(seconds, camera.position, lookedAt.set(helm.view.x, helm.view.y, helm.view.z));
      sea.move(seconds);
      copita?.run(now / 1000);
    }
    // Shadows draw the whole map again. A machine that cannot keep up waits until it is complete
    if (shadowsAreOld && (complete || !pace.overwhelmed)) {
      renderer.shadowMap.needsUpdate = true;
      shadowsAreOld = false;
    }
    renderer.render(scene, camera);
  });

  function settle(group: Group, { file, arrives, only }: Layer): void {
    if (file === 'copita') {
      copita = createCopita(group);
      copita.group.visible = !entrance;
      scene.add(copita.group);
      return;
    }
    if (only) timed.push({ group, only });
    group.traverse((object) => {
      object.matrixAutoUpdate = false;
    });
    entrance?.prepare(group);
    if (arrives === 'from-above' && !calm && !entrance) {
      group.matrixAutoUpdate = true;
      group.position.y = heightOfArrival;
      landing.push({ group, seconds: 0 });
    }
    if (file === 'ground') ground = group;
    scene.add(group);
    solid.push(group);
    paint();
  }

  let complete = false;
  void (async () => {
    const total = layers.reduce((sum, { weight }) => sum + weight, 0);
    const onTheWay: Promise<Group | null>[] = [];
    let weight = 0;
    for (const [index, layer] of layers.entries()) {
      // What is seen first arrives first, also on a slow network. The next two travel meanwhile
      onTheWay.push(
        ...layers
          .slice(onTheWay.length, index + 3)
          .map((next) => loadOrSkip(next, { water: sea.material, isBuilding })),
      );
      // eslint-disable-next-line no-await-in-loop
      const group = await onTheWay[index];
      if (stopped) return;
      if (group) {
        // eslint-disable-next-line no-await-in-loop
        await renderer.compileAsync(group, camera, scene);
        if (stopped) return;
        settle(group, layer);
      } else if (index === 0) {
        // Without ground there is no world. Without a town there is a gap, and that is all
        onState('failed');
        return;
      }
      arrived.add(layer.file);
      weight += layer.weight;
      onProgress(Math.round((weight / total) * 100));
      if (index + 1 === layersToStart) onState('ready');
    }
    complete = true;
    // The shadows that were waiting for the last piece
    changed = true;
    onState('complete');
  })();

  const size = new ResizeObserver(resize);
  size.observe(canvas);
  paint();
  resize();
  tell();

  return {
    steering: {
      turn: helm.turn,
      faceNorth() {
        helm.flyTo({ ...helm.view, azimuth: 0 });
      },
      zoomTo(zoom) {
        helm.comeTo(distanceOf(zoom));
      },
      lookAt(x, z) {
        helm.flyTo(lookAt(helm.view, { x, y: heightAt(x, z) + 2, z }));
      },
      flip() {
        helm.flyTo(flipView(helm.view));
      },
    },
    chooseSky(choice) {
      hours.choose(choice);
      changed = true;
    },
    skip() {
      entrance?.skip();
    },
    goTo(id) {
      if (entrance) finishEntrance();
      if (id) {
        before ??= helm.view;
        helm.flyTo(viewFor(id));
      } else {
        helm.flyTo(before ?? viewFor(undefined));
        before = null;
      }
    },
    goToOverview() {
      before = null;
      helm.flyTo(viewFor(undefined));
    },
    cover(next) {
      covered = next;
      centre();
    },
    stop() {
      stopped = true;
      entrance?.finish();
      renderer.setAnimationLoop(null);
      size.disconnect();
      helm.stop();
      nightMaterials.clear();
      renderer.dispose();
    },
  };
}
