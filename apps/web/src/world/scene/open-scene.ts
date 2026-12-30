import { fieldOfView } from '@bpaz/map-data';
import {
  DirectionalLight,
  HemisphereLight,
  PCFShadowMap,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from 'three';

import { drawByProgram } from './drawing-order.ts';

/** Metres from the lens to the first thing that is drawn. The nearer it is, the worse the card tells what is behind what. */
export const nearest = 1;

interface Options {
  readonly isPhone: boolean;
  /** While it is built the page is behind, and has to be seen. */
  readonly isOverThePage: boolean;
}

export interface OpenScene {
  readonly renderer: WebGLRenderer;
  readonly scene: Scene;
  readonly camera: PerspectiveCamera;
  readonly sun: DirectionalLight;
  readonly ambient: HemisphereLight;
}

/** An empty scene with its light and its camera, on a canvas. Null when this browser cannot draw it. */
export function openScene(
  canvas: HTMLCanvasElement,
  { isPhone, isOverThePage }: Options,
): OpenScene | null {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({
      canvas,
      antialias: true,
      alpha: isOverThePage,
      powerPreference: 'high-performance',
    });
  } catch {
    return null;
  }
  // Asking the card if each shader is right stops everything until it answers. While working, it is worth it
  renderer.debug.checkShaderErrors = import.meta.env.DEV;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  drawByProgram(renderer);

  const scene = new Scene();
  // Who is hidden does not need to know where it is: `run-world.ts` says where each one is before drawing
  scene.matrixWorldAutoUpdate = false;
  const camera = new PerspectiveCamera(fieldOfView, 1, nearest, 3000);
  const ambient = new HemisphereLight();
  const sun = new DirectionalLight();
  sun.castShadow = true;
  // On a phone the whole map is as wide as a hand, and four times fewer dots are all that it can show
  sun.shadow.mapSize.setScalar(isPhone ? 2048 : 4096);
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
  scene.add(sun, sun.target, ambient);
  return { renderer, scene, camera, sun, ambient };
}
