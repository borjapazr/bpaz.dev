/** A piece of the map seen from above, in metres: `x` to the east and `z` to the south. */
export type Shape =
  | { readonly kind: 'disc'; readonly x: number; readonly z: number; readonly radius: number }
  | {
      readonly kind: 'box';
      readonly x: number;
      readonly z: number;
      readonly width: number;
      readonly depth: number;
      /** In radians, against the clock seen from above. */
      readonly turn?: number;
    }
  | {
      readonly kind: 'path';
      readonly points: readonly (readonly [x: number, z: number])[];
      readonly width: number;
    };

export const disc = (x: number, z: number, radius: number): Shape => ({
  kind: 'disc',
  x,
  z,
  radius,
});
export const box = (x: number, z: number, width: number, depth: number, turn = 0): Shape => ({
  kind: 'box',
  x,
  z,
  width,
  depth,
  turn,
});
export const path = (
  width: number,
  ...points: readonly (readonly [x: number, z: number])[]
): Shape => ({ kind: 'path', points, width });

function toSegment(
  x: number,
  z: number,
  [fromX, fromZ]: readonly [number, number],
  [toX, toZ]: readonly [number, number],
): number {
  const [east, south] = [toX - fromX, toZ - fromZ];
  const length = east ** 2 + south ** 2 || 1;
  const along = Math.min(1, Math.max(0, ((x - fromX) * east + (z - fromZ) * south) / length));
  return Math.hypot(x - fromX - east * along, z - fromZ - south * along);
}

/** How far a spot is from the edge of a shape: less than zero inside. */
export function distanceTo(shape: Shape, x: number, z: number): number {
  switch (shape.kind) {
    case 'disc':
      return Math.hypot(x - shape.x, z - shape.z) - shape.radius;
    case 'box': {
      const [cos, sin] = [Math.cos(shape.turn ?? 0), Math.sin(shape.turn ?? 0)];
      const [east, south] = [x - shape.x, z - shape.z];
      const across = Math.abs(east * cos - south * sin) - shape.width / 2;
      const along = Math.abs(east * sin + south * cos) - shape.depth / 2;
      return (
        Math.hypot(Math.max(across, 0), Math.max(along, 0)) + Math.min(Math.max(across, along), 0)
      );
    }
    case 'path': {
      let closest = Infinity;
      for (let index = 1; index < shape.points.length; index++) {
        const [from, to] = [shape.points[index - 1], shape.points[index]];
        if (from && to) closest = Math.min(closest, toSegment(x, z, from, to));
      }
      return closest - shape.width / 2;
    }
  }
}

/** The room that a shape takes, with some margin round it. */
export function roomOf(shape: Shape, margin: number) {
  const reach =
    shape.kind === 'disc'
      ? shape.radius
      : shape.kind === 'box'
        ? Math.hypot(shape.width, shape.depth) / 2
        : shape.width / 2;
  const points = shape.kind === 'path' ? shape.points : [[shape.x, shape.z] as const];
  return {
    west: Math.min(...points.map(([x]) => x)) - reach - margin,
    east: Math.max(...points.map(([x]) => x)) + reach + margin,
    north: Math.min(...points.map(([, z]) => z)) - reach - margin,
    south: Math.max(...points.map(([, z]) => z)) + reach + margin,
  };
}
