import type { CameraView } from '@bpaz/map-data';

import { limits } from './camera.ts';

/** The small map inside the compass: the land seen from above, in a circle of this radius. */
export const dialRadius = 60;
/** What part of it is map. The rest is the rim, which only turns. */
export const rimStart = 46;
export const metreOnDial = 0.41;
export const dialCentre = { x: 22, z: -11 } as const;

interface OnDial {
  readonly x: number;
  readonly y: number;
}

/** Where a point of the map is on the dial, with the north up. */
export function pointOnDial({ x, z }: { readonly x: number; readonly z: number }): OnDial {
  return { x: (x - dialCentre.x) * metreOnDial, y: (z - dialCentre.z) * metreOnDial };
}

const turned = ({ x, y }: OnDial, angle: number): OnDial => ({
  x: x * Math.cos(angle) - y * Math.sin(angle),
  y: x * Math.sin(angle) + y * Math.cos(angle),
});

/** The point of the map under a point of the dial, which turns with the camera. */
export function pointOnMap(point: OnDial, azimuth: number): { x: number; z: number } {
  const { x, y } = turned(point, -azimuth);
  return { x: x / metreOnDial + dialCentre.x, z: y / metreOnDial + dialCentre.z };
}

/** What the camera sees, drawn as a slice of cake that starts under it. */
export function sightOnDial({ x, z, distance, azimuth, elevation }: CameraView) {
  const centre = turned(pointOnDial({ x, z }), azimuth);
  const behind = Math.cos(elevation) * distance * metreOnDial;
  const length = Math.min(30, Math.max(7, behind * 1.35));
  return { x: centre.x, y: centre.y + Math.min(behind, length * 0.74), length };
}

const [closest, farthest] = limits.distance;
const range = Math.log(farthest / closest);

/** Zoom goes from 0, the whole map, to 1, at the door of a house. Each step looks the same. */
export function zoomOf(distance: number): number {
  return Math.min(1, Math.max(0, 1 - Math.log(distance / closest) / range));
}

export function distanceOf(zoom: number): number {
  return closest * Math.exp(range * (1 - Math.min(1, Math.max(0, zoom))));
}

export const headings = [
  'north',
  'northeast',
  'east',
  'southeast',
  'south',
  'southwest',
  'west',
  'northwest',
] as const;
export type Heading = (typeof headings)[number];

/** Where the camera looks. An azimuth of 0 is a camera in the south, so it looks north. */
export function headingOf(azimuth: number): Heading {
  const eighths = Math.round(-azimuth / (Math.PI / 4));
  return headings[((eighths % 8) + 8) % 8] ?? 'north';
}
