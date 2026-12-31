import { groundArea } from '@bpaz/map-data';
import type { Group } from 'three';

import { createHeightMap, type HeightMap } from '../../domain/height-map.ts';
import { createSurveyor } from './heights.ts';
import type { Many } from './many.ts';

export interface Relief {
  /** Only the ground, without what stands on it. */
  readonly ground: HeightMap;
  /** The top of everything. */
  readonly tops: HeightMap;
  /** All that has arrived has been measured. */
  readonly isDone: boolean;
  /** Measures for so many milliseconds. */
  work(milliseconds: number): void;
  /** A piece has arrived: it is measured little by little, and what was known of the roofs is old. */
  measure(piece: Group, map: HeightMap): void;
  /** Houses and trees: what nobody would want to be inside of. Zero until everything has been measured. */
  readonly roofAt: (x: number, z: number) => number;
}

/** How high everything is, for who walks on it and for who flies over it. */
export function createRelief(many: Pick<Many, 'visit'>): Relief {
  const ground = createHeightMap(groundArea);
  const tops = createHeightMap(groundArea);
  const surveyor = createSurveyor();
  let roofs: ReturnType<HeightMap['bulk']> | null = null;

  function measureRoofs(): ReturnType<HeightMap['bulk']> {
    const houses = tops.bulk();
    const trees = createHeightMap(groundArea);
    many.visit((x, y, z, radius) => {
      // A bush is not in the way. And the ball of a tree is wider than its leaves
      if (radius > 0.65) trees.stand({ x, y: y + radius * 0.85, z }, radius * 0.7);
    });
    return (x, z) => Math.max(houses(x, z), trees.at(x, z));
  }

  return {
    ground,
    tops,
    get isDone() {
      return surveyor.isDone;
    },
    work: (milliseconds) => {
      surveyor.work(milliseconds);
    },
    measure(piece, map) {
      roofs = null;
      surveyor.measure(piece, map);
    },
    roofAt(x, z) {
      // Until everything is here it would be old each time
      if (!surveyor.isDone) return 0;
      roofs ??= measureRoofs();
      return roofs(x, z);
    },
  };
}
