import { flipView, isAbove, lookAt } from '../../domain/camera.ts';
import { distanceOf } from '../../domain/dial.ts';
import type { Steering } from '../world.ts';
import type { Helm } from './steer.ts';

/** What the compass asks for, in the words of the helm. */
export function createSteering(helm: Helm, floorAt: (x: number, z: number) => number): Steering {
  return {
    turn: helm.turn,
    faceNorth() {
      helm.flyTo({ ...helm.view, azimuth: 0 });
    },
    zoomTo(zoom) {
      helm.comeTo(distanceOf(zoom));
    },
    lookAt(x, z) {
      helm.flyTo(lookAt(helm.view, { x, y: floorAt(x, z) + 2, z }));
    },
    flip() {
      helm.flyTo(flipView(helm.view));
    },
    zoomBy(times) {
      helm.comeTo(helm.view.distance * times);
    },
    get isFromAbove() {
      return isAbove(helm.view);
    },
  };
}
