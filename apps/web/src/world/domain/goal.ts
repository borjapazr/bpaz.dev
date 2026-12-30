import type { FestivalId, PlaceId, SecretId } from '@bpaz/contracts';
import {
  buoysFromLand,
  type CameraView,
  festivalsOnMap,
  overview,
  placesOnMap,
  secretViews,
  sheetView,
  type Views,
  visitViews,
} from '@bpaz/map-data';

import { fitPlace, fitTo } from './camera.ts';
import type { Buoy } from './life/buoys.ts';

/** What somebody comes to see. Without one, it is the whole map. */
export type Goal =
  | { readonly place: PlaceId; readonly isGuided?: boolean }
  | { readonly buoy: Buoy }
  | { readonly buoys: 'all' }
  /** On its own day and at its best hour, whatever day it is today. */
  | { readonly festival: FestivalId }
  /** Something that hides. It comes out for who comes to see it. */
  | { readonly secret: SecretId };

/** Somebody comes to see him: he does not make them wait. */
export const isBorja = (goal: Goal | undefined): boolean =>
  goal !== undefined && 'place' in goal && goal.place === 'borja';

/** Who has to come out for who comes to see them. His brother too, and not always is he there. */
export function whoComes(goal: Goal | undefined): SecretId | null {
  if (goal && 'secret' in goal) return goal.secret;
  return goal && 'place' in goal && goal.place === 'brother' ? 'mauro' : null;
}

export const festivalOf = (goal: Goal | undefined): FestivalId | null =>
  goal && 'festival' in goal ? goal.festival : null;

/** What the map is going to be seen through. */
export interface Frame {
  /** A phone that stands up has views of its own. */
  readonly isTall: boolean;
  /** The width of what the card leaves free, over its height. */
  readonly aspect: number;
}

/** With this much room, the general view goes from the last buoy to the campus of Vigo. */
const roomForTheCountry = 1.34;
/** And this is what was left next to the card when the views of the places were chosen. */
const roomForAPlace = 1.15;

/** From the side where the drawing sees it, so that both are the same buoy. */
const viewOfBuoy = ({ x, z }: Buoy, isTall: boolean): CameraView => ({
  x,
  y: 2.3,
  z,
  distance: isTall ? 40 : 25,
  azimuth: sheetView.azimuth,
  elevation: 0.2,
});

function chosenView(goal: Goal, isTall: boolean): CameraView {
  const of = ({ tall, wide }: Views) => (isTall ? tall : wide);
  if ('place' in goal) {
    const own = goal.isGuided ? visitViews[goal.place] : undefined;
    return of(own ?? placesOnMap[goal.place]);
  }
  if ('secret' in goal) return of(secretViews[goal.secret]);
  if ('buoys' in goal) return of(buoysFromLand);
  return 'buoy' in goal ? viewOfBuoy(goal.buoy, isTall) : of(festivalsOnMap[goal.festival]);
}

/** Where to look from, as far as it takes to fit in what the card leaves free. */
export function viewFor(goal: Goal | undefined, { isTall, aspect }: Frame): CameraView {
  // The old code is typed anywhere: it is of the whole country
  if (!goal || ('secret' in goal && goal.secret === 'konami'))
    return isTall ? overview.tall : fitTo(overview.wide, aspect, roomForTheCountry);
  const view = chosenView(goal, isTall);
  if (isTall) return view;
  const { distance, ...rest } = fitPlace(view, aspect, roomForAPlace);
  const { farthest = Infinity } = 'place' in goal ? placesOnMap[goal.place] : {};
  return { ...rest, distance: Math.min(distance, farthest) };
}
