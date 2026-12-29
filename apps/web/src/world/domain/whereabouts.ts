import type { Point3 } from './camera.ts';

/** Something round, on the map: its middle and how far it reaches from there. */
export interface Ball extends Point3 {
  readonly radius: number;
}

/** How big a copy is, from the first three numbers of its matrix. Whoever is hidden has been made as big as nothing. */
const sizeAt = (places: ArrayLike<number>, at: number): number =>
  Math.hypot(places[at] ?? 0, places[at + 1] ?? 0, places[at + 2] ?? 0);

/**
 * The ball where all the copies of something fit, wherever they are now. `places` has sixteen numbers for each one, as
 * the card takes them, and `reach` is what the biggest of them would take at its own size. With nobody there is none.
 */
export function ballAround(places: ArrayLike<number>, count: number, reach: number): Ball | null {
  const [low, high] = [
    [Infinity, Infinity, Infinity],
    [-Infinity, -Infinity, -Infinity],
  ];
  let biggest = 0;
  for (let at = 0; at < count * 16; at += 16) {
    const size = Math.max(sizeAt(places, at), sizeAt(places, at + 4), sizeAt(places, at + 8));
    if (size < 1e-6) continue;
    biggest = Math.max(biggest, size);
    for (let axis = 0; axis < 3; axis++) {
      const place = places[at + 12 + axis] ?? 0;
      low[axis] = Math.min(low[axis] ?? place, place);
      high[axis] = Math.max(high[axis] ?? place, place);
    }
  }
  if (biggest === 0) return null;
  const [west = 0, down = 0, north = 0] = low;
  const [east = 0, up = 0, south = 0] = high;
  return {
    x: (west + east) / 2,
    y: (down + up) / 2,
    z: (north + south) / 2,
    radius: Math.hypot(east - west, up - down, south - north) / 2 + reach * biggest,
  };
}
