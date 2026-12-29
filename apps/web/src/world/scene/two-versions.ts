import { Box3, Group, type Object3D, type PerspectiveCamera } from 'three';

import { awayFrom, isSeenWhole, nextToBring, wholeFrom } from '../domain/nearest-first.ts';
import type { Box } from '../domain/vector.ts';
import type { Layer } from '../layers.ts';

/** A piece of the map as it is seen from afar and, once somebody has been near, as it is. */
interface Town {
  readonly layer: Layer;
  readonly afar: Object3D;
  readonly place: Group;
  readonly box: Box;
  whole: Object3D | null;
  /** It is on its way, or it was and it did not arrive. */
  isAsked: boolean;
  away: number;
}

export interface TwoVersions {
  /** The piece that has arrived, seen from afar. Gives back what goes to the map: its place, for this one and the next. */
  put(layer: Layer, afar: Group): Group;
  /** Chooses which version of each piece is seen from here. True when any of them has changed. */
  look(camera: PerspectiveCamera, dotsHigh: number): boolean;
  /** Brings the next piece that is worth it, if nobody else is on its way. */
  bring(load: (layer: Layer) => Promise<Object3D | null>): void;
}

const point = ({ x, y, z }: Box3['min']) => ({ x, y, z });

/**
 * From afar a town with sixty thousand faces is a stamp, and drawing all of them was what made a phone stumble. So it
 * arrives with a tenth of them, that travel in a moment, and the rest comes when somebody gets near. On a computer all
 * of them come, but one after another and with the map already open.
 */
export function createTwoVersions(isPhone: boolean): TwoVersions {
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
        away: Infinity,
      });
      return place;
    },
    look(camera, dotsHigh) {
      const dots = ((camera.projectionMatrix.elements[5] ?? 1) * dotsHigh) / 2;
      reach = wholeFrom(dots, isPhone);
      for (const town of towns) {
        town.away = awayFrom(town.box, camera.position);
        if (town.whole) show(town, isSeenWhole(town.away, reach, town.whole.visible));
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
        isPhone,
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
        show(town, isSeenWhole(town.away, reach, false));
      })();
    },
  };
}
