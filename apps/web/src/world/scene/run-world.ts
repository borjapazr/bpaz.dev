import type { PlaceId } from '@bpaz/contracts';
import { fieldOfView, overview, placesOnMap, type Views } from '@bpaz/map-data';
import {
  DirectionalLight,
  Fog,
  type Group,
  HemisphereLight,
  PCFShadowMap,
  PerspectiveCamera,
  Raycaster,
  Scene,
  Vector2,
  WebGLRenderer,
} from 'three';

import { cameraPosition } from '../domain/camera.ts';
import { nearestPlace } from '../domain/nearest-place.ts';
import { createPace } from '../domain/pace.ts';
import { type Layer, layers, layersToStart } from '../layers.ts';
import { createCopita } from './copita.ts';
import { loadOrSkip, nightMaterials } from './load-layer.ts';
import { moods } from './moods.ts';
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
}

export interface World {
  goTo(place: PlaceId | undefined): void;
  stop(): void;
}

const secondsToLand = 1.3;
const heightOfArrival = 16;

/** Runs the world on a canvas. React only says where to go; everything else happens here. */
export function runWorld({ canvas, place, onState, onProgress, onPlace }: Options): World {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch {
    onState('failed');
    return { goTo() {}, stop() {} };
  }
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const scene = new Scene();
  const camera = new PerspectiveCamera(fieldOfView, 1, 1, 3000);
  const sun = new DirectionalLight();
  const ambient = new HemisphereLight();
  const sky = createSky();
  const sea = createSea();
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
  scene.add(sky.mesh, sea.mesh, sun, sun.target, ambient);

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
    onLeave: () => {},
  });

  const ray = new Raycaster();
  const solid: Group[] = [];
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

  function paint(): void {
    changed = true;
    const isNight = document.documentElement.dataset['theme'] === 'dark';
    const mood = moods[isNight ? 'dark' : 'light'];
    sun.color.set(mood.sunColour);
    sun.intensity = mood.sunPower;
    sun.position.fromArray(mood.sun).add(sun.target.position);
    ambient.color.set(mood.skyLight);
    ambient.groundColor.set(mood.groundLight);
    ambient.intensity = mood.ambientPower;
    scene.fog = new Fog(mood.skyLow, 320, 1150);
    sky.paint(mood);
    sea.paint(mood);
    for (const { group, only } of timed) group.visible = (only === 'night') === isNight;
    for (const [material, glow] of nightMaterials) {
      material.emissiveIntensity = mood.nightLights * glow;
    }
    shadowsAreOld = true;
  }

  function resize(): void {
    const { clientWidth, clientHeight } = canvas;
    if (clientWidth === 0 || clientHeight === 0) return;
    renderer.setPixelRatio(pace.sharpness);
    changed = true;
    renderer.setSize(clientWidth, clientHeight, false);
    camera.aspect = clientWidth / clientHeight;
    // The card covers part of the screen: what matters goes in the middle of what is left
    const [shiftX, shiftY] = isTall()
      ? [0, clientHeight * 0.24]
      : [Math.min(230, clientWidth * 0.16), 0];
    camera.setViewOffset(clientWidth, clientHeight, shiftX, shiftY, clientWidth, clientHeight);
    camera.updateProjectionMatrix();
  }

  const landing: { group: Group; seconds: number }[] = [];
  function land(elapsed: number): void {
    for (const piece of landing) {
      piece.seconds += elapsed;
      const left = 1 - Math.min(1, piece.seconds / secondsToLand);
      piece.group.position.y = heightOfArrival * left ** 3;
      piece.group.updateMatrixWorld(true);
    }
    const before = landing.length;
    for (let index = landing.length - 1; index >= 0; index--) {
      if ((landing[index]?.seconds ?? 0) >= secondsToLand) landing.splice(index, 1);
    }
    if (landing.length !== before) shadowsAreOld = true;
  }

  let stopped = false;
  let before = performance.now();
  renderer.setAnimationLoop((now) => {
    const passed = (now - before) / 1000;
    before = now;
    // After a pause things go on from where they were. A machine that cannot keep up jumps instead
    const elapsed = Math.min(pace.overwhelmed ? 2 : 0.1, passed);
    if (helm.update(elapsed)) changed = true;
    if (landing.length > 0) {
      land(elapsed);
      changed = true;
    }
    if (!pace.shouldDraw(passed, { loading: !complete, changed })) return;
    changed = false;
    if (renderer.getPixelRatio() !== pace.sharpness) resize();
    const { view } = helm;
    const { x, y, z } = cameraPosition(view);
    camera.position.set(x, y, z);
    camera.lookAt(view.x, view.y, view.z);
    sky.mesh.position.copy(camera.position);
    if (!calm) {
      sea.move(now / 1000);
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
      scene.add(copita.group);
      return;
    }
    if (only) timed.push({ group, only });
    group.traverse((object) => {
      object.matrixAutoUpdate = false;
    });
    if (arrives === 'from-above' && !calm) {
      group.matrixAutoUpdate = true;
      group.position.y = heightOfArrival;
      landing.push({ group, seconds: 0 });
    }
    scene.add(group);
    solid.push(group);
    paint();
  }

  let complete = false;
  void (async () => {
    const total = layers.reduce((sum, { weight }) => sum + weight, 0);
    const onTheWay: Promise<Group | null>[] = [];
    let arrived = 0;
    for (const [index, layer] of layers.entries()) {
      // What is seen first arrives first, also on a slow network. The next two travel meanwhile
      onTheWay.push(
        ...layers.slice(onTheWay.length, index + 3).map((next) => loadOrSkip(next, sea.material)),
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
      arrived += layer.weight;
      onProgress(Math.round((arrived / total) * 100));
      if (index + 1 === layersToStart) onState('ready');
    }
    complete = true;
    // The shadows that were waiting for the last piece
    changed = true;
    onState('complete');
  })();

  const size = new ResizeObserver(resize);
  size.observe(canvas);
  const theme = new MutationObserver(paint);
  theme.observe(document.documentElement, { attributeFilter: ['data-theme'] });
  paint();
  resize();

  return {
    goTo(id) {
      helm.flyTo(viewFor(id));
    },
    stop() {
      stopped = true;
      renderer.setAnimationLoop(null);
      size.disconnect();
      theme.disconnect();
      helm.stop();
      nightMaterials.clear();
      renderer.dispose();
    },
  };
}
