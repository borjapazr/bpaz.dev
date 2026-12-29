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

/** How high the ground is at a point. */
export type Floor = (x: number, z: number) => number;

/** How far from the ground the eye stays, in metres of the map. */
const clear = 0.55;
/** What is looked at is this much over the ground: the feet of whoever stands there. */
const overIt = 0.3;
/** Metres up for each one ahead. Before a hill the camera goes up little by little, and not when it is there. */
const climbs = 1.2;
/** Before a house, much more: one may walk along a street with its walls at both sides. */
const climbsWalls = 3;
/** And however high it is, this is the most that somebody goes up for each metre that they move. */
const steepest = 4;
const roundabout = Array.from({ length: 10 }, (_, ring) => (ring + 1) * 0.5).flatMap((far) =>
  Array.from({ length: 8 }, (_, index) => ({
    x: Math.cos((index * Math.PI) / 4) * far,
    z: Math.sin((index * Math.PI) / 4) * far,
    far,
  })),
);

/** The lowest that an eye can be over a place, with what it has around: from inside a hill the map is hollow. */
export function lowestEye(east: number, south: number, floorAt: Floor, slope = climbs): number {
  let floor = Math.max(0, floorAt(east, south));
  for (const { x, z, far } of roundabout) {
    floor = Math.max(floor, floorAt(east + x, south + z) - far * slope);
  }
  return floor + clear;
}

/** The same angle from as high as the ground asks for: who moves goes over the hills. */
export function goOver(view: CameraView, floorAt: Floor): CameraView {
  const eye = cameraPosition(view);
  const missing = lowestEye(eye.x, eye.z, floorAt) - eye.y;
  return missing > 0 ? { ...view, y: view.y + missing } : view;
}

/**
 * The same angle from over the houses and the trees: from inside of them there are only loose faces. Whoever was among
 * them, because a place is looked at from there, gets out as they move, and not at once. `from` is where they were.
 */
export function goOverRoofs(view: CameraView, from: CameraView, roofAt: Floor): CameraView {
  const [eye, was] = [cameraPosition(view), cameraPosition(from)];
  const missing = lowestEye(eye.x, eye.z, roofAt, climbsWalls) - eye.y;
  if (missing <= 0) return view;
  const moved = Math.hypot(eye.x - was.x, eye.y - was.y, eye.z - was.z);
  return { ...view, y: view.y + Math.min(missing, moved * steepest) };
}

/** The same place from as high as the ground asks for: who turns goes round it, and up where there is a hill behind. */
export function turnOver(view: CameraView, floorAt: Floor): CameraView {
  const isClear = (elevation: number) => {
    const eye = cameraPosition({ ...view, elevation });
    return eye.y >= lowestEye(eye.x, eye.z, floorAt);
  };
  if (isClear(view.elevation)) return view;
  let [low, high] = [view.elevation, view.elevation];
  while (high < limits.elevation[1] && !isClear(high)) {
    low = high;
    high += 0.05;
  }
  // What is looked at is inside a hill, and from no angle does it get out
  if (high > limits.elevation[1]) return view;
  for (let halves = 0; halves < 8; halves++) {
    const middle = (low + high) / 2;
    if (isClear(middle)) high = middle;
    else low = middle;
  }
  return { ...view, elevation: high };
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
/** Near the horizon a finger would move whole counties. From here on, the ground is this far. */
const farthestGrip = 2.5;

/** The way of a look through a point of the screen, one metre long. */
export function wayThrough(view: CameraView, { right, up }: OnScreen): Point3 {
  const [sinA, cosA] = [Math.sin(view.azimuth), Math.cos(view.azimuth)];
  const [sinE, cosE] = [Math.sin(view.elevation), Math.cos(view.elevation)];
  const ahead = cosE + up * sinE;
  const way = {
    x: right * cosA - ahead * sinA,
    y: up * cosE - sinE,
    z: -right * sinA - ahead * cosA,
  };
  const long = Math.hypot(way.x, way.y, way.z);
  return { x: way.x / long, y: way.y / long, z: way.z / long };
}

/** What is under a point of the screen at a height. Without one, the height of what is looked at. */
export function groundUnder(view: CameraView, { right, up }: OnScreen, height = view.y): Point3 {
  const [sinA, cosA] = [Math.sin(view.azimuth), Math.cos(view.azimuth)];
  const [sinE, cosE] = [Math.sin(view.elevation), Math.cos(view.elevation)];
  const fall = Math.max(sinE - up * cosE, sinE / farthestGrip);
  const reach = (view.distance * sinE + view.y - height) / fall;
  const ahead = reach * (cosE + up * sinE) - view.distance * cosE;
  const aside = reach * right;
  return {
    x: view.x + aside * cosA - ahead * sinA,
    y: height,
    z: view.z - aside * sinA - ahead * cosA,
  };
}

/** The same view, moved until what is held is under that point of the screen. */
export function holdGround(view: CameraView, held: Point3, point: OnScreen): CameraView {
  const now = groundUnder(view, point, held.y);
  return { ...view, x: view.x + held.x - now.x, z: view.z + held.z - now.z };
}

/** The first thing that a look finds on its way, if it finds any. */
export type Finds = (from: Point3, way: Point3) => Point3 | null;

/**
 * What a finger takes hold of: a roof, a road, the side of a hill, each one at its height. With the ground of what is
 * looked at, whatever is lower would come slower than the finger, and somebody near the ground would go nowhere.
 */
export function takeHold(view: CameraView, point: OnScreen, finds: Finds): Point3 {
  const eye = cameraPosition(view);
  const found = finds(eye, wayThrough(view, point));
  // What is as high as the eye cannot be moved along the ground, and what is too far would come too fast
  const isInReach =
    found !== null &&
    eye.y - found.y > view.distance * Math.sin(view.elevation) * 0.2 &&
    Math.hypot(found.x - eye.x, found.y - eye.y, found.z - eye.z) < view.distance * farthestGrip;
  return isInReach ? found : groundUnder(view, point);
}

/** Where a look meets the ground, in metres from the eye. */
function meetsGround(eye: Point3, way: Point3, floorAt: Floor, farthest: number): number | null {
  const isOver = (far: number) => {
    const [x, z] = [eye.x + way.x * far, eye.z + way.z * far];
    return eye.y + way.y * far > Math.max(0, floorAt(x, z)) + overIt;
  };
  let over = 0;
  for (let far = 0; far < farthest; far += Math.max(0.35, far * 0.03)) {
    if (isOver(far)) {
      over = far;
      continue;
    }
    let under = far;
    for (let halves = 0; halves < 8; halves++) {
      const middle = (over + under) / 2;
      if (isOver(middle)) over = middle;
      else under = middle;
    }
    return over;
  }
  return null;
}

/** From where to where a way is between two edges, for who starts at a point and goes on so much in each metre. */
function between(
  start: number,
  step: number,
  [low, high]: readonly [number, number],
): readonly [from: number, to: number] {
  if (Math.abs(step) < 1e-6) return start < low || start > high ? [1, 0] : [0, Infinity];
  const [one, other] = [(low - start) / step, (high - start) / step];
  return [Math.min(one, other), Math.max(one, other)];
}

/** From where to where a look is over the map, in metres from the eye. */
function overTheMap(eye: Point3, way: Point3): readonly [from: number, to: number] {
  const east = between(eye.x, way.x, limits.east);
  const south = between(eye.z, way.z, limits.south);
  return [Math.max(0, east[0], south[0]), Math.min(limits.distance[1], east[1], south[1])];
}

/** The same picture, looking nearer or farther: the eye is where it was, so nothing changes on the screen. */
function lookAsFarAs(view: CameraView, wanted: number): CameraView {
  const eye = cameraPosition(view);
  const way = wayThrough(view, { right: 0, up: 0 });
  // At the edge of the map the middle of the screen may be out of it
  const [from, to] = overTheMap(eye, way);
  const distance = Math.min(to, Math.max(from, limits.distance[0], wanted));
  if (from > to || distance < limits.distance[0]) return view;
  return {
    ...view,
    x: eye.x + way.x * distance,
    y: eye.y + way.y * distance,
    z: eye.z + way.z * distance,
    distance,
  };
}

/**
 * The same picture, looking at the ground that is really in its middle. Past a hill the camera is as high as it was,
 * and the ground is not: what is far has to be counted as far, or a finger would move it slower than itself. With
 * `atLeast`, the side of a hill that is nearer than that does not count.
 */
export function lookAtGround(view: CameraView, floorAt: Floor, atLeast = 0): CameraView {
  const way = wayThrough(view, { right: 0, up: 0 });
  const far = meetsGround(cameraPosition(view), way, floorAt, limits.distance[1]);
  return lookAsFarAs(view, Math.max(atLeast, far ?? view.distance));
}

/** And looking at the first thing that there is there, a tower or a tree: to turn is to turn around it. */
export function lookAtMiddle(view: CameraView, finds: Finds): CameraView {
  const eye = cameraPosition(view);
  const found = finds(eye, wayThrough(view, { right: 0, up: 0 }));
  if (!found) return view;
  const far = Math.hypot(found.x - eye.x, found.y - eye.y, found.z - eye.z);
  // A branch before the lens is not what somebody is looking at
  return far < limits.distance[0] ? view : lookAsFarAs(view, far);
}

/** The closest that the eye gets to what somebody points at: through a wall there is nothing to see. */
const closest = 3.2;

/** Nearer to what is held, or farther from it. All of the map grows from there, and it stays where it was. */
export function comeCloser(view: CameraView, held: Point3, factor: number): CameraView {
  const eye = cameraPosition(view);
  const away = Math.hypot(eye.x - held.x, eye.y - held.y, eye.z - held.z);
  const wanted = Math.max(factor, Math.min(1, closest / Math.max(closest, away)));
  const distance = clamp(view.distance * wanted, limits.distance);
  const times = distance / view.distance;
  return {
    ...view,
    x: mix(held.x, view.x, times),
    y: mix(held.y, view.y, times),
    z: mix(held.z, view.z, times),
    distance,
  };
}
