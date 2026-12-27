import { type Group, Mesh, Vector3 } from 'three';

import type { HeightMap } from '../domain/height-map.ts';

/** Reads the triangles of a layer into the map of heights. Trees are left out: one looks through. */
export function measure(layer: Group, map: HeightMap): void {
  const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
  layer.traverse((object) => {
    if (!(object instanceof Mesh) || 'isInstancedMesh' in object) return;
    const position = object.geometry.getAttribute('position');
    const corners = object.geometry.index;
    const count = corners?.count ?? position.count;
    const read = (corner: number, to: Vector3) =>
      to
        .fromBufferAttribute(position, corners ? corners.getX(corner) : corner)
        .applyMatrix4(object.matrixWorld);
    for (let corner = 0; corner + 2 < count; corner += 3) {
      map.cover(read(corner, a), read(corner + 1, b), read(corner + 2, c));
    }
  });
}
