import type { CameraView } from '@bpaz/map-data';

import {
  cameraPosition,
  comeCloser,
  type Finds,
  type Floor,
  goOver,
  goOverRoofs,
  groundUnder,
  holdGround,
  keepInside,
  lookAtGround,
  lookAtMiddle,
  type OnScreen,
  type Point3,
  takeHold,
  turnOver,
} from './camera.ts';

/** A map that is let go in full swing goes on, slower and slower: in this time, in seconds, it has lost most of it. */
const swing = 0.325;
/** The fastest that it may go, and when it has stopped, in parts of its distance each second. */
const swings = { most: 5, least: 0.015 };
/** Milliseconds without moving after which a finger that goes was not pushing. */
const stillFor = 50;
/** Milliseconds between two turns of a wheel that are the same one, and how much a mouse may move meanwhile. */
const sameTurn = 400;
const samePoint = 0.012;
/** The most that the map moves at once, in parts of its distance: against a slope, a dot of the finger may be a mile. */
const longest = 0.6;

interface Way {
  readonly x: number;
  readonly z: number;
}

/** Two fingers on the map, from when they came down. */
export interface Pair {
  /** Closer or farther and turned, with the same ground between the fingers. */
  pinch(point: OnScreen, factor: number, turned: number): void;
  tilt(elevation: number): void;
}

/** What a hand does to the map. It only says where the camera has to go: how it gets there is in `scene/camera/steer.ts`. */
export interface Grip {
  readonly goal: CameraView;
  /** It goes on by itself, from the last push. */
  readonly isSwinging: boolean;
  /** Another view to begin from: a flight that has landed, or one that somebody stops. */
  begin(view: CameraView): void;
  /** Whatever was held is not any more, and what was going stops: another finger comes down. */
  stop(): void;
  /** One finger. What it touches first stays under it. At what time, in milliseconds. */
  drag(point: OnScreen, at: number): void;
  /** The finger goes, and the map goes on as it went. */
  letGo(at: number): void;
  takeInTwo(point: OnScreen): Pair;
  /** In parts of the distance: to the right and ahead. */
  slide(right: number, ahead: number): void;
  turn(azimuth: number, elevation: number): void;
  /** Closer to what is under a point, or farther from it. While the wheel goes on turning there, it is the same thing. */
  comeCloser(point: OnScreen, factor: number, at: number): void;
  /** As near as that of what is in the middle. */
  comeTo(distance: number): void;
  /** Moves on what is left of the last push. */
  swingOn(elapsed: number): void;
  /** The same part of the ground under another point: the free side of the screen has changed. */
  shift(from: OnScreen, to: OnScreen): void;
}

/** Nearer to something, or farther. From far away you look from above; up close, almost at eye level. */
function nearer(from: CameraView, to: Point3, factor: number): CameraView {
  const near = comeCloser(from, to, factor);
  // What it has really come closer: where it cannot, it does not lie down on the ground either
  return { ...near, elevation: near.elevation + Math.log(near.distance / from.distance) * 0.12 };
}

/** What the map is like, for whoever goes over it. */
export interface Relief {
  /** The ground, and nothing else. */
  readonly floorAt: Floor;
  /** The top of houses and trees. */
  readonly roofAt: Floor;
  readonly finds: Finds;
}

export function createGrip(start: CameraView, { floorAt, roofAt, finds }: Relief): Grip {
  let goal = start;
  /** From how high they want to look. Turning, a hill may take the camera higher, and past it, it comes back. */
  let wished = start.elevation;
  /** Whether what is looked at is what is in the middle of the screen. When somebody moves, it is not known any more. */
  let isCentred = true;
  let held: Point3 | null = null;
  let isDragging = false;
  let speed = { x: 0, z: 0, at: 0 };
  let push: Way | null = null;
  /** What the wheel is going to, from where on the screen, and when it turned for the last time. */
  let aim: { readonly on: Point3; readonly from: OnScreen; readonly at: number } | null = null;

  const overAll = (next: CameraView): CameraView =>
    goOverRoofs(goOver(next, floorAt), goal, roofAt);
  /** Nearer, farther or from another side. */
  const look = (next: CameraView): void => {
    goal = overAll(keepInside(next));
    wished = goal.elevation;
  };
  /** Another place, seen as this one. False when it could not be exactly there: a hill, or the edge of the map. */
  const goOn = (next: CameraView): boolean => {
    isCentred = false;
    const inside = keepInside(next);
    const over = overAll(inside);
    goal = lookAtGround(over, floorAt);
    return over === inside && inside.x === next.x && inside.z === next.z;
  };
  /** From another angle, around what is in the middle. */
  const goRound = (azimuth: number, elevation: number): void => {
    const next = keepInside({ ...goal, azimuth, elevation });
    wished = next.elevation;
    goal = goOver(turnOver(next, floorAt), floorAt);
  };
  /** To turn is to turn around what is in the middle. It is looked for once, and not with each step. */
  const centre = (): void => {
    if (isCentred) return;
    goal = lookAtMiddle(goal, finds);
    wished = goal.elevation;
    isCentred = true;
  };

  return {
    get goal() {
      return goal;
    },
    get isSwinging() {
      return push !== null;
    },
    begin(view) {
      goal = view;
      wished = view.elevation;
      isCentred = true;
      push = null;
      held = null;
    },
    stop() {
      push = null;
      held = null;
      isDragging = false;
    },
    drag(point, at) {
      push = null;
      held ??= takeHold(goal, point, finds);
      const before = cameraPosition(goal);
      const wanted = holdGround(goal, held, point);
      const [aside, along] = [wanted.x - goal.x, wanted.z - goal.z];
      const share = Math.min(
        1,
        (goal.distance * longest) / Math.max(1e-6, Math.hypot(aside, along)),
      );
      const next = { ...goal, x: goal.x + aside * share, z: goal.z + along * share };
      // If the ground has had its say, it is held again from here: what is owed would be a jump later
      if (!goOn(next) || share < 1) held = takeHold(goal, point, finds);
      const after = cameraPosition(goal);
      const time = Math.max(8, at - speed.at);
      const mixed = (old: number, moved: number) => old * 0.6 + (moved / time) * 0.4;
      speed = isDragging
        ? { x: mixed(speed.x, after.x - before.x), z: mixed(speed.z, after.z - before.z), at }
        : { x: 0, z: 0, at };
      isDragging = true;
    },
    letGo(at) {
      if (isDragging && at - speed.at < stillFor) {
        const [x, z] = [speed.x * 1000, speed.z * 1000];
        const tooFast = Math.max(1, Math.hypot(x, z) / (goal.distance * swings.most));
        push = { x: x / tooFast, z: z / tooFast };
      }
      held = null;
      isDragging = false;
    },
    takeInTwo(point) {
      push = null;
      centre();
      const from = goal;
      const between = takeHold(from, point, finds);
      return {
        pinch(to, factor, turned) {
          const near = nearer(from, between, factor);
          const turnedToo = keepInside({ ...near, azimuth: near.azimuth + turned });
          look(holdGround(turnedToo, between, to));
          isCentred = false;
        },
        tilt(elevation) {
          goal = from;
          goRound(from.azimuth, from.elevation + elevation);
        },
      };
    },
    slide(right, ahead) {
      push = null;
      const [sin, cos] = [Math.sin(goal.azimuth), Math.cos(goal.azimuth)];
      const [aside, forward] = [right * goal.distance, ahead * goal.distance];
      goOn({
        ...goal,
        x: goal.x + aside * cos - forward * sin,
        z: goal.z - aside * sin - forward * cos,
      });
    },
    turn(azimuth, elevation) {
      push = null;
      centre();
      goRound(goal.azimuth + azimuth, wished + elevation);
    },
    comeCloser(point, factor, at) {
      push = null;
      const isSame =
        aim !== null &&
        at - aim.at < sameTurn &&
        Math.hypot(point.right - aim.from.right, point.up - aim.from.up) < samePoint;
      const under = aim && isSame ? aim.on : takeHold(goal, point, finds);
      aim = { on: under, from: aim && isSame ? aim.from : point, at };
      const eye = cameraPosition(goal);
      // What is pointed at may be behind the hill that is in the middle: one goes over it
      const away = Math.hypot(eye.x - under.x, eye.y - under.y, eye.z - under.z);
      goal = lookAtGround(goal, floorAt, away);
      look(holdGround(nearer(goal, under, factor), under, point));
      isCentred = false;
    },
    comeTo(distance) {
      push = null;
      centre();
      look(nearer(goal, goal, distance / goal.distance));
    },
    swingOn(elapsed) {
      if (!push) return;
      const left = Math.exp(-elapsed / swing);
      const way = swing * (1 - left);
      goOn({ ...goal, x: goal.x + push.x * way, z: goal.z + push.z * way });
      push = { x: push.x * left, z: push.z * left };
      if (Math.hypot(push.x, push.z) < goal.distance * swings.least) push = null;
    },
    shift(from, to) {
      goal = holdGround(goal, groundUnder(goal, from), to);
    },
  };
}
