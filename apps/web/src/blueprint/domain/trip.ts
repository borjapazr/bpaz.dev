import { mixViews, type View } from './view.ts';

/** From one thing to another on the drawing, when what matters changes at once and not by scrolling. */
export interface Trip {
  readonly from: View;
  readonly startedAt: number;
  readonly seconds: number;
  /** From 0 to 1, how much it steps back on the way: far things are seen passing by. */
  readonly hop: number;
}

const farAway = 1100;

export function startTrip(from: View, to: View, now: number): Trip {
  const distance = Math.hypot(from.focus.x - to.focus.x, from.focus.y - to.focus.y);
  const far = Math.min(1, distance / farAway);
  return { from, startedAt: now, seconds: 0.55 + 0.75 * far, hop: far };
}

/** The view at a moment of the trip, or null when it has arrived. */
export function viewOnTrip({ from, startedAt, seconds, hop }: Trip, to: View, now: number) {
  const amount = (now - startedAt) / 1000 / seconds;
  if (amount >= 1) return null;
  const view = mixViews(from, to, amount);
  return { ...view, zoom: view.zoom * (1 - 0.3 * hop * Math.sin(Math.PI * amount) ** 2) };
}
