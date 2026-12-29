/** What a mouse, a trackpad or a keyboard asks of the map. The rules are the ones of the maps that people already use. */

interface Held {
  readonly ctrlKey: boolean;
  readonly shiftKey: boolean;
  readonly altKey: boolean;
}

/**
 * Whether dragging turns the map instead of moving it. With a mouse, the right button or the wheel; with a trackpad, that
 * has none of them at hand, the key that each map has chosen: Ctrl in Mapbox, Shift in Google Earth, Option in Apple's.
 */
export function isTurning(press: Held & { readonly button: number }): boolean {
  const { button, ctrlKey, shiftKey, altKey } = press;
  return button === 1 || button === 2 || ctrlKey || shiftKey || altKey;
}

export type WheelMove =
  | { readonly does: 'zoom'; readonly factor: number }
  | { readonly does: 'slide'; readonly right: number }
  | { readonly does: 'turn'; readonly azimuth: number; readonly elevation: number };

const most = 60;
const within = (delta: number) => Math.max(-most, Math.min(most, delta));

/** A wheel, or two fingers on a trackpad. To open or close them arrives as a wheel with Ctrl. */
export function readWheel(
  wheel: Held & { readonly deltaX: number; readonly deltaY: number },
): WheelMove {
  // One by one: what an event of the browser says is not its own, and `...rest` would leave it behind
  const { deltaX, deltaY, ctrlKey, shiftKey, altKey } = wheel;
  if (ctrlKey) return { does: 'zoom', factor: Math.exp(within(deltaY) * 0.012) };
  if (shiftKey || altKey) {
    return { does: 'turn', azimuth: within(deltaX) * 0.005, elevation: within(deltaY) * -0.003 };
  }
  // Two fingers sideways: nobody zooms like that
  if (Math.abs(deltaX) > Math.abs(deltaY)) return { does: 'slide', right: deltaX * 0.5 };
  return { does: 'zoom', factor: Math.exp(within(deltaY) * 0.004) };
}

/** Two fingers that open or close always turn a bit too: that is not wanting to turn. */
const leastTurn = 0.16;

/** What is left of a turn of two fingers once what they do without wanting is taken away. In radians. */
export function wantedTurn(turned: number): number {
  return Math.sign(turned) * Math.max(0, Math.abs(turned) - leastTurn);
}
