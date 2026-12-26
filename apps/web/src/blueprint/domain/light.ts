import type { Point } from './sheet.ts';

/** The light: a beam that is born in the lantern and lands on a pool. */
export interface Light {
  readonly source: Point;
  readonly pool: Point;
  readonly radius: number;
}

const edgePoints = 72;

/** Edge of the pool. It breathes a little: light on paper is never a perfect circle. */
export function poolEdge({ pool, radius }: Light, seconds: number): Point[] {
  return Array.from({ length: edgePoints }, (_, index) => {
    const angle = (index / edgePoints) * Math.PI * 2;
    const wave =
      0.045 * Math.sin(angle * 5 + seconds * 1.3) +
      0.03 * Math.sin(angle * 9 - seconds * 2.1) +
      0.014 * Math.sin(angle * 17 + seconds * 3);
    const distance = radius * (1 + wave);
    return { x: pool.x + Math.cos(angle) * distance, y: pool.y + Math.sin(angle) * distance };
  });
}

/**
 * The two points where the beam touches the pool. They are the tangents from the lantern, so
 * beam and pool are one single shape. Null when the lantern is inside the pool.
 */
export function beamTouches({ source, pool, radius }: Light): readonly [Point, Point] | null {
  const dx = pool.x - source.x;
  const dy = pool.y - source.y;
  const distance = Math.hypot(dx, dy);
  if (distance <= radius) return null;
  const direction = Math.atan2(dy, dx);
  const opening = Math.asin(radius / distance);
  const reach = Math.sqrt(distance ** 2 - radius ** 2);
  const touch = (side: 1 | -1): Point => ({
    x: source.x + Math.cos(direction + side * opening) * reach,
    y: source.y + Math.sin(direction + side * opening) * reach,
  });
  return [touch(-1), touch(1)];
}
