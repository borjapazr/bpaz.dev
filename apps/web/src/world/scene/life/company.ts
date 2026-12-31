import {
  BatchedMesh,
  BufferGeometry,
  DoubleSide,
  Mesh,
  MeshLambertMaterial,
  type Object3D,
} from 'three';

import { extendMaterial } from '../materials/extend-material.ts';
import { streetLight } from '../materials/street-light.ts';

/** A part of somebody: a head, a forearm. Its mesh stays in its place, and only says where that is. */
interface Part {
  readonly mesh: Mesh;
  readonly id: number;
}

export interface Company {
  /** What is drawn: all of them at once. */
  readonly mesh: Object3D;
  /** Takes charge of the parts of somebody. Whoever moves them goes on moving them as before. */
  join(somebody: Object3D): void;
  /** Where everybody is now, just before each drawing. */
  follow(): void;
}

/** For whoever is at their door when the map opens. When more come, it makes more room. */
const room = { parts: 96, points: 36_000, corners: 190_000 } as const;

/**
 * Painted on its points, and with nothing of its own. The legs, that bend in their shader, and the glass of a helmet are
 * drawn apart.
 */
const isPart = (one: Object3D): one is Mesh =>
  one instanceof Mesh &&
  one.name.startsWith('move_') &&
  one.material instanceof MeshLambertMaterial &&
  one.material.vertexColors &&
  !one.material.transparent &&
  !one.material.map &&
  one.geometry instanceof BufferGeometry &&
  one.geometry.hasAttribute('color') &&
  one.geometry.hasAttribute('normal');

const isThere = (part: Object3D): boolean => {
  for (let one: Object3D | null = part; one; one = one.parent) if (!one.visible) return false;
  return true;
};

class Everybody extends BatchedMesh {
  readonly parts: Part[] = [];

  #show(isShown: (part: Mesh) => boolean): void {
    for (const { mesh, id } of this.parts) this.setVisibleAt(id, isShown(mesh));
  }

  // Some take their own shade with them, and the one of the map would be the second
  override onBeforeShadow(...what: Parameters<BatchedMesh['onBeforeShadow']>): void {
    this.#show((part) => part.castShadow && isThere(part));
    super.onBeforeShadow(...what);
  }

  override onAfterShadow(): void {
    this.#show(isThere);
  }
}

/**
 * Whoever has joints is made of ten or twelve parts, and each one was a drawing: with four people and a dog in the
 * square they were a third of all of them, and a phone spends more in asking for a drawing than in making it. Here
 * all the parts of everybody are drawn at once.
 */
export function createCompany(): Company {
  const skin = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  extendMaterial(skin, [streetLight]);
  const everybody = new Everybody(room.parts, room.points, room.corners, skin);
  everybody.name = 'company';
  everybody.castShadow = true;
  everybody.receiveShadow = true;
  // Each part is looked at on its own, and what all of them take together says nothing
  everybody.frustumCulled = false;
  everybody.sortObjects = false;
  everybody.matrixAutoUpdate = false;

  function makeRoom({ geometry }: Mesh): void {
    if (everybody.instanceCount >= everybody.maxInstanceCount) {
      everybody.setInstanceCount(everybody.instanceCount * 2);
    }
    const points = geometry.getAttribute('position').count;
    const corners = geometry.index?.count ?? points;
    if (everybody.unusedVertexCount >= points && everybody.unusedIndexCount >= corners) return;
    everybody.setGeometrySize(
      everybody.geometry.getAttribute('position').count * 2 + points,
      (everybody.geometry.index?.count ?? 0) * 2 + corners,
    );
  }

  return {
    mesh: everybody,
    join(somebody) {
      somebody.traverse((one) => {
        if (!isPart(one)) return;
        makeRoom(one);
        const id = everybody.addInstance(everybody.addGeometry(one.geometry));
        everybody.parts.push({ mesh: one, id });
        // On no layer: nobody draws it, and it is still shown or hidden by whoever moves it
        one.layers.disableAll();
      });
    },
    follow() {
      for (const { mesh, id } of everybody.parts) {
        const isSeen = isThere(mesh);
        everybody.setVisibleAt(id, isSeen);
        if (isSeen) everybody.setMatrixAt(id, mesh.matrixWorld);
      }
    },
  };
}
