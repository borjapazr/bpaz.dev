import type { DirectionalLight, PerspectiveCamera, Scene, WebGLRenderer } from 'three';

import type { Many } from './land/many.ts';
import type { Company } from './life/company.ts';
import { shadowPaper } from './open-scene.ts';

interface Options {
  readonly renderer: WebGLRenderer;
  readonly scene: Scene;
  readonly camera: PerspectiveCamera;
  readonly sun: DirectionalLight;
  readonly many: Pick<Many, 'castShadows'>;
  readonly company: Pick<Company, 'follow'>;
}

export interface Painter {
  /** Asks the card for a picture of the map as it is now. With its shadows, it draws the whole map twice. */
  draw(isWithShadows: boolean): void;
  /** The same, and waits until the card has finished. Gives back what it has taken, in seconds. */
  drawAndWait(isWithShadows: boolean): number;
}

export function createPainter({ renderer, scene, camera, sun, many, company }: Options): Painter {
  const oneDot = new Uint8Array(4);

  /** Where each thing is on the map. More than half of who lives here is not there now, or is waiting for its scene. */
  function placeEverybody(): void {
    for (const thing of scene.children) if (thing.visible) thing.updateMatrixWorld();
    company.follow();
  }

  function draw(isWithShadows: boolean): void {
    placeEverybody();
    renderer.shadowMap.needsUpdate = isWithShadows;
    if (isWithShadows) {
      many.castShadows(true);
      // Not before the first ones: a paper with nothing on it says that there is no sun
      sun.shadow.map ??= shadowPaper(sun.shadow);
    }
    renderer.render(scene, camera);
    if (isWithShadows) many.castShadows(false);
  }

  return {
    draw,
    drawAndWait(isWithShadows) {
      const before = performance.now();
      draw(isWithShadows);
      // Asking for one dot waits until the card has finished, and then it is known what a drawing costs
      const gl = renderer.getContext();
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, oneDot);
      return (performance.now() - before) / 1000;
    },
  };
}
