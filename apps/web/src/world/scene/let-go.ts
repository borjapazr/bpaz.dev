import {
  InstancedMesh,
  Line,
  type Material,
  Mesh,
  MeshLambertMaterial,
  type Object3D,
  Points,
  type Scene,
  Sprite,
  Texture,
  type WebGLRenderer,
} from 'three';

import { type CardAccounts, shrink } from '../../shared/stage/card-accounts.ts';
import { unlit } from './night-lights.ts';
import { picturesOf as picturesWornBy } from './picture.ts';

const isObject = (value: unknown): value is object => typeof value === 'object' && value !== null;

const hasMaterial = (one: Object3D): one is Mesh | Points | Line | Sprite =>
  one instanceof Mesh || one instanceof Points || one instanceof Line || one instanceof Sprite;

/** What each material has asked the card for, also what `extendMaterial` adds, that is not in the material. */
function picturesOf(renderer: WebGLRenderer, material: Material): Texture[] {
  const known = renderer.properties.get(material);
  if (!isObject(known) || !('uniforms' in known) || !isObject(known.uniforms)) return [];
  return Object.values(known.uniforms)
    .map((uniform: unknown) => (isObject(uniform) && 'value' in uniform ? uniform.value : null))
    .filter((value) => value instanceof Texture);
}

/** One piece that is not on the map any more. What it wears together with the one that stays is not touched. */
export function letGoOfPiece(piece: Object3D, stays: Object3D): void {
  const shared = new Set<Texture>([unlit, ...picturesWornBy(stays).flat()]);
  for (const picture of picturesWornBy(piece).flat()) if (!shared.has(picture)) picture.dispose();
  piece.traverse((one) => {
    if (!(one instanceof Mesh)) return;
    if (one instanceof InstancedMesh) one.dispose();
    const { geometry, material } = one as Mesh;
    geometry.dispose();
    // What only casts a shadow wears the same as all the others
    for (const each of [material].flat()) if (each instanceof MeshLambertMaterial) each.dispose();
  });
  piece.removeFromParent();
}

/**
 * Leaves nothing of a visit behind. The grain of the stone, the shore or the lights of the cars are the same ones
 * in every visit, and each of them remembers every renderer that has drawn it, to tell it when it goes. If nobody
 * says so, all of the maps of the past stay in memory, each with its canvas and its page. A phone does not have
 * room for five.
 *
 * What is shared is not lost: the next visit takes it to its own card.
 */
export function letGo(renderer: WebGLRenderer, scene: Scene, accounts: CardAccounts): void {
  scene.traverse((one) => {
    // Shadows and instances have something of their own in the card
    if ('dispose' in one && typeof one.dispose === 'function') one.dispose();
    if (!hasMaterial(one)) return;
    one.geometry.dispose();
    for (const material of [one.material].flat()) {
      for (const picture of picturesOf(renderer, material)) picture.dispose();
      material.dispose();
    }
  });
  renderer.dispose();
  // What was taken to the card and never drawn, that nobody else knows of
  accounts.close();
  // The card is given back now, and not when somebody tidies up. While working, React mounts everything twice on
  // the same canvas, and the second time it is still needed
  const { domElement } = renderer;
  setTimeout(() => {
    if (domElement.isConnected) return;
    shrink(domElement);
    if (!renderer.getContext().isContextLost()) renderer.forceContextLoss();
  });
}
