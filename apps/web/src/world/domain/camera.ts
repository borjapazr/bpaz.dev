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
