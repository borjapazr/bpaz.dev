/** The drawing and the coloured picture share one sheet, so both fall on the same place. */
export const sheet = { width: 2000, height: 1000 } as const;

export interface Point {
  readonly x: number;
  readonly y: number;
}

/** Lantern of the lighthouse on the sheet: every light starts here. */
export const lantern: Point = { x: 837, y: 496 };
