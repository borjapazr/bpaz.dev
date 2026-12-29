/** The drawing and the coloured picture share one sheet, so both fall on the same place. */
export const sheet = { width: 2000, height: 1000 } as const;

/**
 * The country does not fit in one sheet. The first one goes from the open sea to the cathedral,
 * and is the one that draws itself. The second one, with Vigo and the antenna, only arrives when
 * somebody looks that way. The pictures overlap a little, so that no seam is seen.
 */
export const sheets = {
  home: { from: 0, to: 2000 },
  east: { from: 1996, to: 3200 },
} as const;
export type SheetName = keyof typeof sheets;

/**
 * What is at the left of the first one: open sea, with who works on it. Only a big screen has room for it, so it has no
 * coloured picture and nobody sends the light there. `tools/world/src/draw-plan.ts` draws it, with the other two.
 */
export const openSea = { from: -1400, to: 420 } as const;
/** With less than this at each side of the page, nobody would see it. In pixels. */
export const roomForTheSea = 120;

export interface Point {
  readonly x: number;
  readonly y: number;
}

/** Lantern of the lighthouse on the sheet: every light starts here. */
export const lantern: Point = { x: 837, y: 496 };
