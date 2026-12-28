import type { Document } from '@gltf-transform/core';

import { takeGroups } from './take-away.ts';

/** The corner that `art/pieces/inditex.py` measures from, how the road turns it and how big it is. */
const campus = { x: -15.5, z: -35, turn: -1.08, scale: 0.76 } as const;
/** In the coordinates of its plan. Behind it, the car park with a roof of solar panels stays. */
const grounds = { west: -18.4, east: 18.6, north: -10.7, south: 15.2 } as const;

/** The headquarters of the sketch leave: every building of them is modelled again. */
export function clearCampus(document: Document): number {
  const [cos, sin] = [Math.cos(campus.turn), Math.sin(campus.turn)];
  return takeGroups(document, ({ middle: [x, y, z] }) => {
    const [east, south] = [x - campus.x, z - campus.z];
    const across = (east * cos - south * sin) / campus.scale;
    const along = (east * sin + south * cos) / campus.scale;
    return (
      y > 3.2 &&
      across > grounds.west &&
      across < grounds.east &&
      along > grounds.north &&
      along < grounds.south
    );
  });
}
