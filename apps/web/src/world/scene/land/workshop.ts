import type { Object3D, PerspectiveCamera, Scene, WebGLRenderer } from 'three';

import { nextTurn } from '../turns.ts';

export interface Workshop {
  /** Makes the shaders of something that is about to come. When it says so, drawing it stops nobody. */
  readonly prepare: (coming: readonly Object3D[]) => Promise<void>;
}

/**
 * Shaders are made one after another, each thing in its turn. Everybody who lives on the map arrives at the same moment
 * with sixty shaders of their own, and all of them at once stopped a phone for a second, just when the map opens.
 */
export function createWorkshop(
  renderer: WebGLRenderer,
  scene: Scene,
  camera: PerspectiveCamera,
  isOver: () => boolean,
): Workshop {
  let last: Promise<void> = Promise.resolve();
  async function make(one: Object3D, before: Promise<void>): Promise<void> {
    await before;
    // The visit has ended while they were on their way
    if (isOver()) return;
    await renderer.compileAsync(one, camera, scene);
    await nextTurn();
  }
  return {
    async prepare(coming) {
      const everybody = coming.map((one) => {
        const mine = make(one, last);
        // Whoever cannot be made does not stop the ones that come behind
        last = mine.catch(() => {});
        return mine;
      });
      await Promise.all(everybody);
    },
  };
}
