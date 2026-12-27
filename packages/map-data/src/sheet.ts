import type { CameraView, PointOnMap } from './view.ts';

/** The camera that made the drawing of the home page: see `art/world/home-camera.json`. */
export const sheetView: CameraView = {
  x: -45.88,
  y: 10.04,
  z: 11.24,
  distance: 111,
  azimuth: -0.62,
  elevation: 0.36,
};

export const sheetSize = { width: 2000, height: 1000 } as const;
/** What fits in half a sheet, one metre ahead of the camera. */
export const sheetReach = { sideways: 0.482308, upwards: 0.241154 } as const;

/** Where a point of the map falls on the drawing. East of Santiago it goes past the first sheet. */
export function onSheet({ x, y, z }: PointOnMap): { x: number; y: number } {
  const { azimuth, elevation, distance } = sheetView;
  const [sinA, cosA] = [Math.sin(azimuth), Math.cos(azimuth)];
  const [sinE, cosE] = [Math.sin(elevation), Math.cos(elevation)];
  const [east, high, south] = [x - sheetView.x, y - sheetView.y, z - sheetView.z];
  const right = east * cosA - south * sinA;
  const near = east * sinA + south * cosA;
  const up = high * cosE - near * sinE;
  const ahead = distance - high * sinE - near * cosE;
  return {
    x: ((1 + right / ahead / sheetReach.sideways) / 2) * sheetSize.width,
    y: ((1 - up / ahead / sheetReach.upwards) / 2) * sheetSize.height,
  };
}
