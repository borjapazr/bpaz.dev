import type { CameraView } from '@bpaz/map-data';

export interface Point3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export const limits = {
  distance: [5, 420],
  elevation: [0.06, 1.5],
  east: [-66, 104],
  south: [-110, 100],
} as const;

const clamp = (value: number, [low, high]: readonly [number, number]): number =>
  Math.min(high, Math.max(low, value));
const mix = (from: number, to: number, amount: number): number => from + (to - from) * amount;

export function cameraPosition({ x, y, z, distance, azimuth, elevation }: CameraView): Point3 {
  const flat = Math.cos(elevation) * distance;
  return {
    x: x + Math.sin(azimuth) * flat,
    y: y + Math.sin(elevation) * distance,
    z: z + Math.cos(azimuth) * flat,
  };
}

/**
 * Farther, if what is left free is too narrow for what has to be seen. The aspect is the width of
 * the free part of the screen over its height, and `needs` the one from which the view was made.
 */
export function fitTo(view: CameraView, aspect: number, needs: number): CameraView {
  return aspect >= needs || aspect <= 0
    ? view
    : { ...view, distance: Math.min(limits.distance[1], (view.distance * needs) / aspect) };
}

/** Near enough to be the same place seen from the same side. */
export function isSameView(one: CameraView, other: CameraView): boolean {
  return (
    Math.hypot(one.x - other.x, one.z - other.z) < other.distance * 0.03 &&
    Math.abs(Math.log(one.distance / other.distance)) < 0.1 &&
    Math.abs(turnTowards(one.azimuth, other.azimuth)) < 0.1 &&
    Math.abs(one.elevation - other.elevation) < 0.08
  );
}

/** Straight from above there is no up. A bit less is the same to the eye. */
const above = 1.5;
const isAbove = ({ elevation }: CameraView): boolean => elevation > 1.3;

/** The same place seen as a map, with the north up, or standing in it again. */
export function flipView(view: CameraView): CameraView {
  return isAbove(view)
    ? { ...view, elevation: 0.5 }
    : { ...view, elevation: above, azimuth: 0, distance: Math.max(90, view.distance) };
}

/** Another point of the map, from where the camera is looking and near enough to see it well. */
export function lookAt(view: CameraView, point: Point3): CameraView {
  const distance = clamp(view.distance, [34, 72]);
  return keepInside({
    ...view,
    ...point,
    distance,
    elevation: isAbove(view) ? view.elevation : 0.3 + distance * 0.0035,
  });
}

/** Keeps the visitor over the map and never under the ground or upside down. */
export function keepInside(view: CameraView): CameraView {
  return {
    ...view,
    x: clamp(view.x, limits.east),
    z: clamp(view.z, limits.south),
    distance: clamp(view.distance, limits.distance),
    elevation: clamp(view.elevation, limits.elevation),
  };
}

/** The short way round from one bearing to another. */
export function turnTowards(from: number, to: number): number {
  const turn = (to - from) % (Math.PI * 2);
  if (turn > Math.PI) return turn - Math.PI * 2;
  if (turn < -Math.PI) return turn + Math.PI * 2;
  return turn;
}

/**
 * A flight between two views. Long ones climb on the way, so the camera never goes through a hill
 * and the visitor sees where they are being taken.
 */
export function flyBetween(from: CameraView, to: CameraView, progress: number): CameraView {
  const t = progress * progress * (3 - 2 * progress);
  const travel = Math.hypot(to.x - from.x, to.z - from.z);
  const climb = Math.sin(Math.PI * t) * Math.min(90, travel * 0.55);
  return {
    x: mix(from.x, to.x, t),
    y: mix(from.y, to.y, t),
    z: mix(from.z, to.z, t),
    distance: Math.exp(mix(Math.log(from.distance), Math.log(to.distance), t)) + climb,
    azimuth: from.azimuth + turnTowards(from.azimuth, to.azimuth) * t,
    elevation:
      mix(from.elevation, to.elevation, t) + Math.sin(Math.PI * t) * Math.min(0.3, travel / 260),
  };
}

export function flightSeconds(from: CameraView, to: CameraView): number {
  const travel = Math.hypot(to.x - from.x, to.z - from.z);
  const zoom = Math.abs(Math.log(to.distance / from.distance));
  return Math.min(3, 0.9 + travel / 90 + zoom * 0.35);
}
