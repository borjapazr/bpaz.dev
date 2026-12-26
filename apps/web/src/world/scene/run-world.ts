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
import { type Layer, layers, layersToStart } from '../layers.ts';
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

  function paint(): void {
    const mood = moods[document.documentElement.dataset['theme'] === 'dark' ? 'dark' : 'light'];
    sun.color.set(mood.sunColour);
    sun.intensity = mood.sunPower;
    sun.position.fromArray(mood.sun).add(sun.target.position);
    ambient.color.set(mood.skyLight);
    ambient.groundColor.set(mood.groundLight);
    ambient.intensity = mood.ambientPower;
    scene.fog = new Fog(mood.skyLow, 320, 1150);
    sky.paint(mood);
    sea.paint(mood);
    for (const material of nightMaterials) material.emissiveIntensity = mood.nightLights;
    renderer.shadowMap.needsUpdate = true;
  }

  function resize(): void {
    const { clientWidth, clientHeight } = canvas;
    if (clientWidth === 0 || clientHeight === 0) return;
    renderer.setPixelRatio(sharpness);
    renderer.setSize(clientWidth, clientHeight, false);
    camera.aspect = clientWidth / clientHeight;
    // The card covers part of the screen: what matters goes in the middle of what is left
    const [shiftX, shiftY] = isTall()
      ? [0, clientHeight * 0.24]
      : [Math.min(230, clientWidth * 0.16), 0];
    camera.setViewOffset(clientWidth, clientHeight, shiftX, shiftY, clientWidth, clientHeight);
    camera.updateProjectionMatrix();
  }

  /** Sharpness is what gives way when a machine struggles. What is on the map never does. */
  let sharpness = Math.min(2, devicePixelRatio || 1);
  let slowFrames = 0;
  let quickFrames = 0;
  function govern(elapsed: number): void {
    // A very late frame counts as several, or the slowest machines would wait the longest
    slowFrames = elapsed > 0.024 ? slowFrames + elapsed / 0.024 : Math.max(0, slowFrames - 2);
    quickFrames = elapsed < 0.0175 ? quickFrames + 1 : 0;
    if (slowFrames > 30 && sharpness > 0.75) {
      sharpness = Math.max(0.75, sharpness * 0.8);
      slowFrames = 0;
      resize();
    } else if (quickFrames > 600 && sharpness < Math.min(2, devicePixelRatio || 1)) {
      sharpness = Math.min(2, devicePixelRatio || 1, sharpness * 1.15);
      quickFrames = 0;
      resize();
    }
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
    if (landing.length !== before) renderer.shadowMap.needsUpdate = true;
  }

  /**
   * On a machine that cannot keep up, drawing and loading fight for it and both lose. While
   * layers arrive it draws twice a second, and the world is complete much sooner.
   */
  let lateFrames = 0;
  let lastDrawn = 0;
  function givesWay(now: number, gap: number): boolean {
    if (complete) return false;
    if (gap > 120) lateFrames++;
    if (lateFrames < 5 || now - lastDrawn > 500) {
      lastDrawn = now;
      return false;
    }
    return true;
  }

  let stopped = false;
  let before = performance.now();
  renderer.setAnimationLoop((now) => {
    if (givesWay(now, now - before)) return;
    const elapsed = Math.min(0.1, (now - before) / 1000);
    before = now;
    helm.update(elapsed);
    const { view } = helm;
    const { x, y, z } = cameraPosition(view);
    camera.position.set(x, y, z);
    camera.lookAt(view.x, view.y, view.z);
    sky.mesh.position.copy(camera.position);
    if (!calm) sea.move(now / 1000);
    if (landing.length > 0) land(elapsed);
    renderer.render(scene, camera);
    if (complete) govern(elapsed);
  });

  function settle(group: Group, { arrives }: Layer): void {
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
      onTheWay.push(...layers.slice(onTheWay.length, index + 3).map(loadOrSkip));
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
