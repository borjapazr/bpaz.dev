import type { CameraView } from '@bpaz/map-data';

export interface Point3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export const limits = {
  // The general view of a phone is the farthest of all, and has to fit
  distance: [5, 500],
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

/** How much farther a place may be seen from: beyond this it would be too small to be worth a visit. */
const farthestStep = 2;

/**
 * The same for a place, which has things around that can be lost: it goes back a bit less than it would
 * take to see all of them. On a tablet that stands up, what is left next to the card is a narrow strip.
 */
export function fitPlace(view: CameraView, aspect: number, needs: number): CameraView {
  if (aspect >= needs || aspect <= 0) return view;
  const steps = Math.min(farthestStep, (needs / aspect) ** 0.8);
  return { ...view, distance: view.distance * steps };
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
export const isAbove = ({ elevation }: CameraView): boolean => elevation > 1.3;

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

/** How far from the ground the eye stays, in metres of the map. */
const clear = 0.55;
/** And what it looks at. */
const overIt = 0.3;

/**
 * Never inside a hill: from there the map is seen from below, hollow and upside down. What is looked at
 * goes up with the ground, and the eye goes up round it until there is air under it.
 */
export function stayOverGround(
  view: CameraView,
  floorAt: (x: number, z: number) => number,
): CameraView {
  const floorOf = (x: number, z: number) => Math.max(0, floorAt(x, z));
  const y = Math.max(view.y, floorOf(view.x, view.z) + overIt);
  const isClear = (elevation: number) => {
    const eye = cameraPosition({ ...view, y, elevation });
    return eye.y >= floorOf(eye.x, eye.z) + clear;
  };
  let { elevation } = view;
  for (let step = 0; step < 40 && !isClear(elevation); step++) elevation += 0.035;
  return y === view.y && elevation === view.elevation ? view : { ...view, y, elevation };
}

/** The short way round from one bearing to another. */
export function turnTowards(from: number, to: number): number {
  const turn = (to - from) % (Math.PI * 2);
  if (turn > Math.PI) return turn - Math.PI * 2;
  if (turn < -Math.PI) return turn + Math.PI * 2;
  return turn;
}

/** The same view, with its bearing counted from the one of now: a whole turn more is the same place, and a turn on itself. */
export function byTheShortWay(from: CameraView, to: CameraView): CameraView {
  return { ...to, azimuth: from.azimuth + turnTowards(from.azimuth, to.azimuth) };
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

/** How fast it changes, in a second. */
export function speedBetween(before: CameraView, now: CameraView, seconds: number): CameraView {
  const each = (from: number, to: number) => (seconds > 0 ? (to - from) / seconds : 0);
  return {
    x: each(before.x, now.x),
    y: each(before.y, now.y),
    z: each(before.z, now.z),
    distance: each(before.distance, now.distance),
    azimuth: each(before.azimuth, now.azimuth),
    elevation: each(before.elevation, now.elevation),
  };
}

/**
 * Somebody presses another place while the camera is still on its way. It does not stop to begin again: it goes on
 * as it went, less and less, while it turns to where it has to go now.
 */
export function carryOn(
  view: CameraView,
  push: CameraView,
  seconds: number,
  progress: number,
): CameraView {
  const left = seconds * (1 - progress) ** 3;
  return {
    x: view.x + push.x * left,
    y: view.y + push.y * left,
    z: view.z + push.z * left,
    distance: Math.max(1, view.distance + push.distance * left),
    azimuth: view.azimuth + push.azimuth * left,
    elevation: Math.max(0.05, view.elevation + push.elevation * left),
  };
}

export function flightSeconds(from: CameraView, to: CameraView): number {
  const travel = Math.hypot(to.x - from.x, to.z - from.z);
  const zoom = Math.abs(Math.log(to.distance / from.distance));
  return Math.min(3, 0.9 + travel / 90 + zoom * 0.35);
}

/**
 * A point of the screen, from the one where the camera looks: to the right and up, as many times as
 * the distance to it.
 */
export interface OnScreen {
  readonly right: number;
  readonly up: number;
}
interface OnGround {
  readonly x: number;
  readonly z: number;
}

/** Near the horizon a finger would move whole counties. From here on, the ground is this far. */
const farthestGrip = 2.5;

/** What part of the ground is under a point of the screen, at the height of what is looked at. */
export function groundUnder(view: CameraView, { right, up }: OnScreen): OnGround {
  const [sinA, cosA] = [Math.sin(view.azimuth), Math.cos(view.azimuth)];
  const [sinE, cosE] = [Math.sin(view.elevation), Math.cos(view.elevation)];
  const fall = Math.max(sinE - up * cosE, sinE / farthestGrip);
  const reach = (view.distance * sinE) / fall;
  const ahead = reach * (cosE + up * sinE) - view.distance * cosE;
  const aside = reach * right;
  return { x: view.x + aside * cosA - ahead * sinA, z: view.z - aside * sinA - ahead * cosA };
}

/** The same view, moved until that part of the ground is under that point of the screen. */
export function holdGround(view: CameraView, ground: OnGround, point: OnScreen): CameraView {
  const now = groundUnder(view, point);
  return { ...view, x: view.x + ground.x - now.x, z: view.z + ground.z - now.z };
}
