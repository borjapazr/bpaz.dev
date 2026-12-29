import type { Spot } from './domain/spots.ts';
import { startTrip, type Trip, viewOnTrip } from './domain/trip.ts';
import { mixViews, type View, viewOfSpot } from './domain/view.ts';

export interface Camera {
  /** The view for this frame, from where the page is and what the visitor pays attention to. */
  look(now: number, elapsed: number, page: View, spot: Spot | null): View;
}

/** Follows the scroll closely, and makes a trip when what matters changes at once. */
export function createCamera(calm: boolean): Camera {
  let view: View | null = null;
  let about: Spot['id'] | null = null;
  let trip: Trip | null = null;
  return {
    look(now, elapsed, page, spot) {
      const goal = spot ? viewOfSpot(spot, page) : page;
      const changed = (spot?.id ?? null) !== about;
      about = spot?.id ?? null;
      if (!view || calm) return (view = isSame(view, goal) ? view : goal);
      if (changed) trip = startTrip(view, goal, now);
      const onTrip = trip && viewOnTrip(trip, goal, now);
      if (!onTrip) trip = null;
      return (view = onTrip ?? approach(view, goal, elapsed));
    },
  };
}

function isSame(one: View | null, other: View): one is View {
  return one !== null && apart(one, other) === 0;
}

function apart(from: View, to: View): number {
  return (
    Math.abs(from.focus.x - to.focus.x) +
    Math.abs(from.focus.y - to.focus.y) +
    Math.abs(from.zoom - to.zoom) * 500 +
    Math.abs(from.veilStart - to.veilStart) * 200 +
    Math.abs(from.room - to.room) * 200 +
    Math.abs(from.alone - to.alone) * 200
  );
}

/** Goes after the scroll with a little delay, and really stops when it arrives. */
function approach(from: View, to: View, elapsed: number): View {
  const distance = apart(from, to);
  if (distance < 0.2) return distance === 0 ? from : to;
  return mixViews(from, to, inverseSmooth(1 - Math.exp(-elapsed * 9)));
}

/** `mixViews` eases its amount. This undoes it, so the approach has an even speed. */
function inverseSmooth(value: number): number {
  // Outside of 0 to 1 it is not a number, and a view that is not a number never comes back
  const amount = Math.min(1, Math.max(0, value));
  return 0.5 - Math.sin(Math.asin(1 - 2 * amount) / 3);
}
