import {
  BufferGeometry,
  Float32BufferAttribute,
  type Group,
  Mesh,
  type Object3D,
  Vector3,
} from 'three';

import type { Mood } from '../sky/moods.ts';

/** Something of the map that moves on its own. */
export interface Moving {
  readonly objects: readonly Object3D[];
  paint(mood: Mood): void;
  /** Seconds since the last time, and since the beginning. */
  move(elapsed: number, seconds: number): void;
  /** For who asks for less movement: nobody has moved, but the map is looked at from somewhere else. */
  look?(): void;
}

/**
 * The shape of one of the models of a file, in metres. They travel in small integers, and their
 * node is what makes them big: whoever moves them needs them at their size.
 */
export function shapeOf(file: Group, name: string): BufferGeometry {
  const node = file.getObjectByName(name);
  const mesh = node instanceof Mesh ? node : node?.children.find((child) => child instanceof Mesh);
  if (!(mesh instanceof Mesh)) throw new Error(`There is no ${name} in the file`);
  mesh.updateWorldMatrix(true, false);
  const packed = mesh.geometry.getAttribute('position');
  const points = new Float32Array(packed.count * 3);
  const point = new Vector3();
  for (let index = 0; index < packed.count; index++) {
    point
      .fromBufferAttribute(packed, index)
      .applyMatrix4(mesh.matrixWorld)
      .toArray(points, index * 3);
  }
  const shape = new BufferGeometry();
  shape.setIndex(mesh.geometry.index);
  shape.setAttribute('position', new Float32BufferAttribute(points, 3));
  // Without one, its material asks the card where each face looks
  if (mesh.geometry.hasAttribute('normal')) {
    shape.setAttribute('normal', mesh.geometry.getAttribute('normal'));
  }
  shape.setAttribute('color', mesh.geometry.getAttribute('color'));
  return shape;
}
