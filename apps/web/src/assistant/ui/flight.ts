interface Point {
  readonly x: number;
  readonly y: number;
}

/** How a bird goes from one place to another: up first, and she sits down slowly. */
export interface Flight {
  readonly lasts: number;
  /** Where she is at each moment, counted from where she lands, and how much she leans. */
  readonly steps: readonly (Point & { readonly lean: number })[];
}

const steps = 14;
/** Fast at the beginning, and nobody lands at full speed. */
const ease = (part: number) => 1 - (1 - part) ** 2.6;

/** `from` is where she was, seen from where she is going to be. Null if it is not worth opening the wings. */
export function flightFrom({ x, y }: Point): Flight | null {
  const far = Math.hypot(x, y);
  if (far < 24) return null;
  // Across the whole bar she takes her time
  const lasts = Math.min(1250, 430 + far * 0.75);
  // The farther she goes, the higher the arc
  const rises = Math.min(150, 34 + far * 0.2);
  const way = Math.sign(-x);
  return {
    lasts,
    steps: Array.from({ length: steps + 1 }, (_, step) => {
      const along = ease(step / steps);
      const left = 1 - along;
      return {
        x: x * left,
        y: y * left - rises * Math.sin(along * Math.PI),
        // Nose up when she leaves, and back when she brakes
        lean: way * -16 * Math.cos(along * Math.PI) * Math.sin(Math.min(1, along * 1.15) * Math.PI),
      };
    }),
  };
}
