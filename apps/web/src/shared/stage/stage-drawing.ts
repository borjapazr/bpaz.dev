/** Where the sheet of the drawing is on the screen. Its top left corner, in pixels. */
interface Placement {
  readonly scale: number;
  readonly x: number;
  readonly y: number;
}

let placement: Placement | null = null;
let element: HTMLElement | null = null;

/**
 * The drawing behind every page, for whoever has to put something exactly on top of it. The slices
 * do not know each other: the drawing says here where it is, and the world moves it from here.
 */
export const stageDrawing = {
  get placement(): Placement | null {
    return placement;
  },
  place(next: Placement, on: HTMLElement | null): void {
    placement = next;
    element = on;
  },
  /** Closer, around a point of the screen, and as faint as asked. */
  move(closer: number, around: { readonly x: number; readonly y: number }, opacity: number): void {
    if (!element) return;
    element.style.transformOrigin = `${around.x}px ${around.y}px`;
    element.style.transform = closer === 1 ? '' : `scale(${closer.toFixed(5)})`;
    element.style.opacity = opacity === 1 ? '' : opacity.toFixed(3);
  },
};
