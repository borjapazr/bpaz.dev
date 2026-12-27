import type { CameraView } from '@bpaz/map-data';

import { flyBetween, turnTowards } from '../camera.ts';
import { ease, moments } from './timeline.ts';

/** What the camera sees, one metre ahead of it: how far to each side. */
export interface Window {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

/** Where the drawing of the home page is on the screen. */
export interface SheetPlacement {
  readonly scale: number;
  readonly x: number;
  readonly y: number;
}

export interface ScreenSize {
  readonly width: number;
  readonly height: number;
}

/** The camera that made the drawing: see `art/world/home-camera.json`. */
export const sheetView: CameraView = {
  x: -45.88,
  y: 10.04,
  z: 11.24,
  distance: 111,
  azimuth: -0.62,
  elevation: 0.36,
};
const sheet = { width: 2000, height: 1000, sideways: 0.482308, upwards: 0.241154 } as const;

/**
 * The part of the sheet that is on the screen, as a camera sees it. With it the map falls exactly
 * on its own drawing, wherever the page has left it.
 */
export function windowOfSheet({ scale, x, y }: SheetPlacement, screen: ScreenSize): Window {
  const across = (pixel: number) => (((pixel - x) / scale / sheet.width) * 2 - 1) * sheet.sideways;
  const up = (pixel: number) => (1 - ((pixel - y) / scale / sheet.height) * 2) * sheet.upwards;
  return { left: across(0), right: across(screen.width), top: up(0), bottom: up(screen.height) };
}

/** The window of an ordinary camera, moved to leave room for what covers the map. */
export function windowOfCamera(
  fieldOfView: number,
  { width, height }: ScreenSize,
  offset: { readonly x: number; readonly y: number },
): Window {
  const top = Math.tan((fieldOfView * Math.PI) / 360);
  const pixel = (top * 2) / height;
  const side = (width * pixel) / 2;
  return {
    left: -side + offset.x * pixel,
    right: side + offset.x * pixel,
    top: top - offset.y * pixel,
    bottom: -top - offset.y * pixel,
  };
}

const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;

export function mixWindows(from: Window, to: Window, amount: number): Window {
  return {
    left: mix(from.left, to.left, amount),
    right: mix(from.right, to.right, amount),
    top: mix(from.top, to.top, amount),
    bottom: mix(from.bottom, to.bottom, amount),
  };
}

/** At the foot of the lighthouse with the whole country behind: its light is seen going over it. */
const atTheLighthouse = {
  wide: { x: -50.4, y: 8.4, z: 7.3, distance: 46, azimuth: -0.98, elevation: 0.15 },
  tall: { x: -51.6, y: 7, z: 6.9, distance: 92, azimuth: -0.74, elevation: 0.34 },
} as const satisfies Record<string, CameraView>;

/** How far the camera has left the sheet behind: from 0, still on it, to 1. */
export function offTheSheet(clock: number): number {
  return ease((clock - moments.leavesTheSheet) / (moments.ignite - moments.leavesTheSheet));
}

/** Where the camera is: still on the drawing, down to the lighthouse and back with its light. */
export function viewDuring(clock: number, goal: CameraView, isTall: boolean): CameraView {
  const near = isTall ? atTheLighthouse.tall : atTheLighthouse.wide;
  if (clock < moments.turnsBack) return mixViews(sheetView, near, offTheSheet(clock));
  const back = (clock - moments.turnsBack) / (moments.end - moments.turnsBack);
  return flyBetween(near, goal, Math.min(1, back));
}

function mixViews(from: CameraView, to: CameraView, amount: number): CameraView {
  return {
    x: mix(from.x, to.x, amount),
    y: mix(from.y, to.y, amount),
    z: mix(from.z, to.z, amount),
    distance: Math.exp(mix(Math.log(from.distance), Math.log(to.distance), amount)),
    azimuth: from.azimuth + turnTowards(from.azimuth, to.azimuth) * amount,
    elevation: mix(from.elevation, to.elevation, amount),
  };
}

/** While they build, the sheet comes a little closer, towards the lantern. */
export function pushIn(clock: number): number {
  return 1 + 0.1 * ease((clock - 0.3) / (moments.leavesTheSheet - 0.3));
}
