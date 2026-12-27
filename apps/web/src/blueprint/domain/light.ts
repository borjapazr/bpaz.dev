import type { Point } from './sheet.ts';

/** The light: a beam that is born in the lantern and lands on a pool. How it looks is in `light-shader.ts`. */
export interface Light {
  readonly source: Point;
  readonly pool: Point;
  readonly radius: number;
}
