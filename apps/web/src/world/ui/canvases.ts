/** One where there has been a map, waiting for the next. How the card has to draw on it was said once, for ever. */
let spare: { readonly canvas: HTMLCanvasElement; readonly isLight: boolean } | null = null;

/**
 * The map is drawn on the same canvas in every visit. A card goes with its canvas, and Safari only lets go of both when it
 * tidies up. It does not while something moves on the page, and it does not know what they weigh: with a new one each time,
 * fifty megabytes stayed behind until the phone closed all of it.
 */
export const canvases = {
  take(isLight: boolean): HTMLCanvasElement {
    const last = spare;
    spare = null;
    // A phone takes the card away also when nobody is looking
    const isGood =
      last?.isLight === isLight && last.canvas.getContext('webgl2')?.isContextLost() === false;
    if (isGood) return last.canvas;
    const canvas = document.createElement('canvas');
    canvas.tabIndex = 0;
    return canvas;
  },
  /** The map that was on it has been taken away. */
  keep(canvas: HTMLCanvasElement, isLight: boolean): void {
    // The hand that was over something that could be pressed
    canvas.removeAttribute('style');
    spare = { canvas, isLight };
  },
};
