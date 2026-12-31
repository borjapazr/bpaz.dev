import { type BufferAttribute, type Group, type Matrix4, Mesh, Vector3 } from 'three';

import type { HeightMap } from '../../domain/height-map.ts';

/** The triangles of a piece, where they were when it arrived: afterwards it comes down from the sky. */
interface Survey {
  readonly position: Mesh['geometry']['attributes'][string];
  readonly corners: BufferAttribute | null;
  readonly count: number;
  readonly place: Matrix4;
  readonly map: HeightMap;
}

/** How many triangles are read before looking at the clock again. */
const handful = 400;

export interface Surveyor {
  /** Nothing is waiting to be read. */
  readonly isDone: boolean;
  /** Reads the triangles of a layer into the map of heights. Trees are left out: one looks through. */
  measure(layer: Group, map: HeightMap): void;
  /** Works for so many milliseconds. With no limit, until it is done. */
  work(milliseconds?: number): void;
}

/**
 * Knows how high everything is. A country has some hundred thousand triangles, and reading a town of them
 * at once stops the map for a moment, just when it is coming down: it is done a bit in each frame.
 */
export function createSurveyor(): Surveyor {
  const [a, b, c] = [new Vector3(), new Vector3(), new Vector3()];
  const waiting: Survey[] = [];
  let corner = 0;
  const read = ({ position, corners, place }: Survey, at: number, to: Vector3) =>
    to.fromBufferAttribute(position, corners ? corners.getX(at) : at).applyMatrix4(place);
  return {
    get isDone() {
      return waiting.length === 0;
    },
    measure(layer, map) {
      layer.traverse((object) => {
        if (!(object instanceof Mesh) || 'isInstancedMesh' in object) return;
        const position = object.geometry.getAttribute('position');
        const corners = object.geometry.index;
        const count = corners?.count ?? position.count;
        waiting.push({ position, corners, count, place: object.matrixWorld.clone(), map });
      });
    },
    work(milliseconds = Infinity) {
      const until = performance.now() + milliseconds;
      for (let now = waiting[0]; now; now = waiting[0]) {
        const end = Math.min(now.count - 2, corner + handful * 3);
        for (; corner < end; corner += 3) {
          now.map.cover(read(now, corner, a), read(now, corner + 1, b), read(now, corner + 2, c));
        }
        if (corner + 2 >= now.count) {
          waiting.shift();
          corner = 0;
        }
        if (performance.now() > until) return;
      }
    },
  };
}
