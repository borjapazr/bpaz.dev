import { fieldOfView } from '@bpaz/map-data';
import {
  DepthTexture,
  DirectionalLight,
  type DirectionalLightShadow,
  HemisphereLight,
  LessEqualCompare,
  LinearFilter,
  PCFShadowMap,
  PerspectiveCamera,
  RedFormat,
  Scene,
  setConsoleFunction,
  UnsignedShortType,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three';

import { type CardAccounts, keepAccounts } from '../../shared/stage/card-accounts.ts';
import { drawByProgram } from './drawing-order.ts';

/** Metres from the lens to the first thing that is drawn. The nearer it is, the worse the card tells what is behind what. */
export const nearest = 1;

/**
 * A browser without one of its shortcuts draws the same, and three.js says so in the console at each visit. Everything
 * else that it has to say is said.
 */
setConsoleFunction((how: 'log' | 'warn' | 'error', message: string, ...more: unknown[]) => {
  if (!message.endsWith('extension not supported.')) console[how](message, ...more);
});

interface Options {
  readonly isInHand: boolean;
  /** Here it did not fit once: it asks for as little as it can. */
  readonly isLight: boolean;
  /** While it is built the page is behind, and has to be seen. */
  readonly isOverThePage: boolean;
  /** The system has taken the card away, with all that was on it. */
  readonly onLost: () => void;
}

export interface OpenScene {
  readonly renderer: WebGLRenderer;
  /** What this visit has asked of the card. */
  readonly accounts: CardAccounts;
  /** Whoever comes after, on the same canvas, wants to be the one who is told that the card has gone. */
  readonly stopWaiting: () => void;
  readonly scene: Scene;
  readonly camera: PerspectiveCamera;
  readonly sun: DirectionalLight;
  readonly ambient: HemisphereLight;
}

/**
 * What the shadows are drawn on. The one that three.js makes by itself takes eight bytes for each dot: four of a depth that
 * could tell apart two sheets of paper, and four of a colour that nobody looks at. Here they are two, that tell six
 * millimetres of the map, and one, because a card wants a colour to draw on. On a computer it goes from 128 MB to 48.
 */
export function shadowPaper({ mapSize: { x: side } }: DirectionalLightShadow): WebGLRenderTarget {
  const depth = new DepthTexture(side, side, UnsignedShortType);
  depth.name = 'shadows of the sun';
  // As three.js asks for it: the card compares, and softens the edge
  depth.compareFunction = LessEqualCompare;
  depth.minFilter = LinearFilter;
  depth.magFilter = LinearFilter;
  return new WebGLRenderTarget(side, side, { format: RedFormat, depthTexture: depth });
}

/** An empty scene with its light and its camera, on a canvas. Null when this browser cannot draw it. */
export function openScene(
  canvas: HTMLCanvasElement,
  { isInHand, isLight, isOverThePage, onLost }: Options,
): OpenScene | null {
  const wanted = { antialias: !isLight, powerPreference: 'high-performance' } as const;
  // Before three.js, that would ask for it back: what comes back is empty, and all that was open on the phone has gone
  // with it. It is better to begin again, on another canvas
  const tell = (event: Event): void => {
    event.stopImmediatePropagation();
    onLost();
  };
  canvas.addEventListener('webglcontextlost', tell);
  // three.js gets this same one when it asks for it, and by then everything that it makes is written down
  const card = canvas.getContext('webgl2', { ...wanted, alpha: true, stencil: false });
  if (!card) return null;
  const accounts = keepAccounts(card);
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ ...wanted, canvas, alpha: isOverThePage });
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
  // In a hand the whole map is as wide as the hand, and four times fewer dots are all that it can show
  sun.shadow.mapSize.setScalar(isLight ? 1024 : isInHand ? 2048 : 4096);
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
  return {
    renderer,
    accounts,
    stopWaiting() {
      canvas.removeEventListener('webglcontextlost', tell);
    },
    scene,
    camera,
    sun,
    ambient,
  };
}
