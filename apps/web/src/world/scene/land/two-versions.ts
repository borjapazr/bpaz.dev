import { Box3, Group, type Object3D } from 'three';

import type { Point3 } from '../../domain/camera.ts';
import type { Sight } from '../../domain/levels.ts';
import {
  awayFrom,
  isSeenWhole,
  isWorthKeeping,
  nextToBring,
  type Room,
  wholeFrom,
} from '../../domain/nearest-first.ts';
import type { Box } from '../../domain/vector.ts';
import type { Layer } from '../../layers.ts';

/** A piece of the map as it is seen from afar and, once somebody has been near, as it is. */
interface Town {
  readonly layer: Layer;
  readonly afar: Object3D;
  readonly place: Group;
  readonly box: Box;
  whole: Object3D | null;
  /** It is on its way, or it was and it did not arrive. */
  isAsked: boolean;
  /** From where the map is looked at now. */
  eye: number;
  /** From where it is going to be looked at, once the camera stops. */
  away: number;
}

export interface TwoVersions {
  /** The piece that has arrived, seen from afar. Gives back what goes to the map: its place, for this one and the next. */
  put(layer: Layer, afar: Group): Group;
  /** Chooses which version of each piece is seen from here. `goal` is where the camera is going. True when any changes. */
  look(sight: Sight, goal: Point3): boolean;
  /** Brings the next piece that is worth it, if nobody else is on its way. */
  bring(load: (layer: Layer) => Promise<Object3D | null>): void;
}

const point = ({ x, y, z }: Box3['min']) => ({ x, y, z });

interface Options {
  /** Where there is little, only what is near is here, and what is left behind goes. */
  readonly room: Room;
  /** One with all its faces is not worth its room any more. The one from afar stays in its place. */
  readonly letGo: (whole: Object3D, afar: Object3D) => void;
}

/**
 * From afar a town with sixty thousand faces is a stamp, and drawing all of them was what made a phone stumble. So it
 * arrives with a third of them, that travel in a moment, and the rest comes when somebody gets near. On a computer all
 * of them come, but one after another and with the map already open.
 */
export function createTwoVersions({ room, letGo }: Options): TwoVersions {
  const towns: Town[] = [];
  let isBusy = false;
  let reach = 0;

  let hasChanged = false;
  const show = ({ afar, whole }: Town, isWhole: boolean): void => {
    if (!whole || whole.visible === isWhole) return;
    whole.visible = isWhole;
    afar.visible = !isWhole;
    hasChanged = true;
  };
  /** Nobody is near, and nobody is on their way. */
  const leave = (town: Town): void => {
    const { whole, afar, eye, away } = town;
    if (!whole || whole.visible) return;
    if (isWorthKeeping(Math.min(eye, away), reach, room)) return;
    town.whole = null;
    town.isAsked = false;
    letGo(whole, afar);
  };

  return {
    put(layer, afar) {
      const place = new Group();
      place.add(afar);
      const box = new Box3().setFromObject(afar);
      towns.push({
        layer,
        afar,
        place,
        box: { from: point(box.min), to: point(box.max) },
        whole: null,
        isAsked: false,
        eye: Infinity,
        away: Infinity,
      });
      return place;
    },
    look(sight, goal) {
      reach = wholeFrom(sight.dots, room);
      for (const town of towns) {
        town.eye = awayFrom(town.box, sight);
        town.away = awayFrom(town.box, goal);
        if (town.whole) show(town, isSeenWhole(town.eye, reach, town.whole.visible));
        leave(town);
      }
      const changed = hasChanged;
      hasChanged = false;
      return changed;
    },
    bring(load) {
      if (isBusy || reach === 0) return;
      const town = nextToBring(
        towns.filter(({ isAsked }) => !isAsked),
        reach,
        room,
      );
      if (!town) return;
      town.isAsked = true;
      isBusy = true;
      void (async () => {
        const whole = await load(town.layer);
        isBusy = false;
        // Without it the map goes on as it was. A network that has failed once is not asked again
        if (!whole) return;
        town.whole = whole;
        town.place.add(whole);
        whole.updateMatrixWorld(true);
        show(town, isSeenWhole(town.eye, reach, false));
      })();
    },
  };
}
