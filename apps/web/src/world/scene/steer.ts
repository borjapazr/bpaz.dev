import { type CameraView, fieldOfView } from '@bpaz/map-data';

import {
  byTheShortWay,
  carryOn,
  flightSeconds,
  flyBetween,
  groundUnder,
  holdGround,
  keepInside,
  type OnScreen,
  stayOverGround,
  speedBetween,
  turnTowards,
} from '../domain/camera.ts';
import { isTurning, readWheel, wantedTurn } from '../domain/steering.ts';

export interface Helm {
  readonly view: CameraView;
  /** The camera is where it has to be. Until then, nobody else may correct it. */
  readonly isStill: boolean;
  /** Somebody is moving it, or has just let go. */
  readonly isInHand: boolean;
  flyTo(view: CameraView, atOnce?: boolean): void;
  /** Turns around what is in the centre, in radians. */
  readonly turn: (azimuth: number, elevation: number) => void;
  comeTo(distance: number): void;
  /** Whatever changes on the screen meanwhile, the map stays where it was. */
  steady(change: () => void): void;
  /** Moves the camera on. True while something is moving. */
  update(elapsed: number): boolean;
  stop(): void;
}

interface Point {
  readonly x: number;
  readonly y: number;
}

interface Options {
  readonly canvas: HTMLCanvasElement;
  readonly start: CameraView;
  readonly calm: boolean;
  /** Where on the canvas is what the camera looks at. It is not the middle: the card covers a part. */
  readonly middle: () => Point;
  /** A press without dragging. In pixels of the canvas. */
  readonly onPress: (x: number, y: number) => void;
  readonly onLeave: () => void;
  /** How high the ground is at a point. */
  readonly floorAt: (x: number, z: number) => number;
}

const parts = ['x', 'y', 'z', 'distance', 'azimuth', 'elevation'] as const;
const still: CameraView = { x: 0, y: 0, z: 0, distance: 0, azimuth: 0, elevation: 0 };

interface Flight {
  readonly from: CameraView;
  readonly to: CameraView;
  seconds: number;
  readonly total: number;
  /** How it was moving when it began. */
  readonly push: CameraView;
}

/** Half of what is seen from top to bottom, from a distance of one. */
const halfHeight = Math.tan((fieldOfView * Math.PI) / 360);
/** What a press may move and still be a press. A finger is not as steady as a mouse. */
const slack = { mouse: 5, touch: 10 };
/** The hand lets go, but the card may still be folding. */
const afterHand = 700;
/** How long a map that is let go in full swing goes on, in milliseconds of its speed. */
const swing = 130;

/** What the two fingers are doing, and how all was when they came down. */
interface Pair {
  readonly from: readonly [Point, Point];
  readonly view: CameraView;
  readonly ground: ReturnType<typeof groundUnder>;
  does: 'pinch' | 'tilt' | null;
}

/** Only Safari says how two fingers turn on a trackpad, and in its own way: it is in no standard. */
interface TrackpadEvent extends Event {
  readonly scale: number;
  /** In degrees, with the clock. */
  readonly rotation: number;
  /** Where it is, if it says so: it is not an event of a mouse. */
  readonly clientX?: number;
  readonly clientY?: number;
}

const isOfTrackpad = (event: Event): event is TrackpadEvent =>
  'scale' in event && 'rotation' in event;

const between = (one: Point, two: Point): Point => ({
  x: (one.x + two.x) / 2,
  y: (one.y + two.y) / 2,
});
const gap = (one: Point, two: Point) => Math.hypot(one.x - two.x, one.y - two.y);
const slope = (one: Point, two: Point) => Math.atan2(two.y - one.y, two.x - one.x);

/** Two fingers up or down together tilt the map. Anything else is to come closer, turn or move. */
function whatTheyDo([a, b]: Pair['from'], one: Point, two: Point): Pair['does'] {
  const [first, second] = [one.y - a.y, two.y - b.y];
  const most = Math.max(gap(a, one), gap(b, two));
  const least = Math.min(gap(a, one), gap(b, two));
  if (least < 5 && most < 16) return null;
  const isTogether = Math.sign(first) === Math.sign(second) && Math.abs(first - second) < most / 2;
  const isUpright = Math.abs(first) > Math.abs(one.x - a.x) * 1.5;
  return isTogether && isUpright && least >= 5 ? 'tilt' : 'pinch';
}

/**
 * Moves like any map: what is touched stays under the finger. Drag, wheel and pinch. To turn, two fingers, any other button
 * or a key while dragging. And everything with the keyboard. What each thing means is in `domain/steering.ts`.
 */
export function createHelm({
  canvas,
  start,
  calm,
  middle,
  onPress,
  onLeave,
  floorAt,
}: Options): Helm {
  const abort = new AbortController();
  const { signal } = abort;
  let view = start;
  let goal = start;
  let flight: Flight | null = null;
  /** How fast each thing changes now, in a second. */
  let going = still;
  const fingers = new Map<number, { x: number; y: number }>();
  const keys = new Set<string>();
  let travelled = 0;
  let turning = false;

  const change = (next: Partial<CameraView>): void => {
    flight = null;
    goal = stayOverGround(keepInside({ ...goal, ...next }), floorAt);
  };
  const pan = (dx: number, dy: number): void => {
    const step = (goal.distance * 1.08) / canvas.clientHeight;
    const cos = Math.cos(goal.azimuth);
    const sin = Math.sin(goal.azimuth);
    const forward = dy / Math.max(0.35, Math.sin(goal.elevation));
    change({
      x: goal.x - (dx * cos + forward * sin) * step,
      z: goal.z + (dx * sin - forward * cos) * step,
    });
  };
  const turn = (azimuth: number, elevation: number): void => {
    change({ azimuth: goal.azimuth + azimuth, elevation: goal.elevation + elevation });
  };
  const zoom = (factor: number): void => {
    // From far away you look from above; up close, almost at eye level
    const distance = goal.distance * factor;
    change({ distance, elevation: goal.elevation + Math.log(factor) * 0.12 });
  };

  const onScreen = ({ x, y }: Point): OnScreen => {
    const { x: middleX, y: middleY } = middle();
    const unit = (2 * halfHeight) / canvas.clientHeight;
    return { right: (x - middleX) * unit, up: (middleY - y) * unit };
  };
  /** From where the camera is, and not from where it was being taken. */
  const takeOver = (): void => {
    if (!flight) return;
    goal = view;
    flight = null;
  };
  const isPressing = (kind: string): boolean =>
    travelled <= (kind === 'touch' ? slack.touch : slack.mouse);

  /** What is held with one finger, and how fast it goes. */
  let held: ReturnType<typeof groundUnder> | null = null;
  let speed = { x: 0, z: 0, at: 0 };
  let pair: Pair | null = null;
  let handAt = -Infinity;

  function drag(point: Point, at: number): void {
    takeOver();
    held ??= groundUnder(goal, onScreen(point));
    const before = goal;
    change(holdGround(goal, held, onScreen(point)));
    const time = Math.max(8, at - speed.at);
    const mixed = (old: number, moved: number) => old * 0.6 + (moved / time) * 0.4;
    speed = { x: mixed(speed.x, goal.x - before.x), z: mixed(speed.z, goal.z - before.z), at };
  }

  /** Closer or farther and turned, with the same ground under the fingers. */
  function pinch(
    from: Pick<Pair, 'view' | 'ground'>,
    { factor, turned, at }: { factor: number; turned: number; at: Point },
  ): void {
    const next = keepInside({
      ...from.view,
      distance: from.view.distance * factor,
      azimuth: from.view.azimuth + wantedTurn(turned),
      // From far away you look from above; up close, almost at eye level
      elevation: from.view.elevation + Math.log(factor) * 0.12,
    });
    change(holdGround(next, from.ground, onScreen(at)));
  }

  function usePair(): void {
    const [one, two] = [...fingers.values()];
    if (!one || !two) return;
    if (!pair) {
      takeOver();
      const ground = groundUnder(goal, onScreen(between(one, two)));
      pair = { from: [one, two], view: goal, ground, does: null };
    }
    pair.does ??= whatTheyDo(pair.from, one, two);
    if (!pair.does) return;
    const [a, b] = pair.from;
    if (pair.does === 'tilt') {
      const down = between(one, two).y - between(a, b).y;
      change({ ...pair.view, elevation: pair.view.elevation + down * 0.005 });
      return;
    }
    pinch(pair, {
      factor: gap(a, b) / Math.max(1, gap(one, two)),
      turned: turnTowards(slope(a, b), slope(one, two)),
      at: between(one, two),
    });
  }

  canvas.addEventListener(
    'pointerdown',
    (event) => {
      canvas.setPointerCapture(event.pointerId);
      // The first finger of a touch: if any other was left behind, it is not there any more
      if (event.isPrimary) fingers.clear();
      fingers.set(event.pointerId, { x: event.offsetX, y: event.offsetY });
      turning = isTurning(event);
      held = null;
      pair = null;
      if (fingers.size === 1) travelled = 0;
    },
    { signal },
  );
  canvas.addEventListener(
    'pointermove',
    (event) => {
      const before = fingers.get(event.pointerId);
      if (!before) return;
      const now = { x: event.offsetX, y: event.offsetY };
      const wasPressing = isPressing(event.pointerType);
      travelled += gap(before, now);
      fingers.set(event.pointerId, now);
      if (fingers.size === 1 && isPressing(event.pointerType)) return;
      if (wasPressing || handAt === -Infinity) onLeave();
      handAt = event.timeStamp;
      if (fingers.size > 1) usePair();
      else if (turning) turn(-(now.x - before.x) * 0.006, (now.y - before.y) * 0.004);
      else drag(now, event.timeStamp);
    },
    { signal },
  );
  const release = (event: PointerEvent): void => {
    // Before anything else: if what is pressed fails, the finger is gone all the same
    if (!fingers.delete(event.pointerId)) return;
    const isLast = fingers.size === 0;
    const isDragged = held !== null && isLast && event.type === 'pointerup';
    held = null;
    pair = null;
    if (isDragged && !calm && event.timeStamp - speed.at < 50) {
      change({ x: goal.x + speed.x * swing, z: goal.z + speed.z * swing });
    }
    speed = { x: 0, z: 0, at: 0 };
    if (event.type === 'pointerup' && isLast && isPressing(event.pointerType) && !turning) {
      onPress(event.offsetX, event.offsetY);
    }
    // One of two has gone: the other one goes on by itself, and is not pressing anything
    if (!isLast) travelled = slack.touch + 1;
  };
  canvas.addEventListener('pointerup', release, { signal });
  canvas.addEventListener('pointercancel', release, { signal });
  canvas.addEventListener('lostpointercapture', release, { signal });
  canvas.addEventListener(
    'contextmenu',
    (event) => {
      event.preventDefault();
    },
    { signal },
  );
  canvas.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault();
      onLeave();
      takeOver();
      const move = readWheel(event);
      if (move.does === 'slide') {
        pan(-move.right, 0);
        return;
      }
      if (move.does === 'turn') {
        turn(move.azimuth, move.elevation);
        return;
      }
      // It comes closer to what is under the mouse
      const point = onScreen({ x: event.offsetX, y: event.offsetY });
      const ground = groundUnder(goal, point);
      zoom(move.factor);
      change(holdGround(goal, ground, point));
    },
    { signal, passive: false },
  );
  // In Windows the button of the wheel leaves the page moving on its own
  canvas.addEventListener(
    'mousedown',
    (event) => {
      if (event.button === 1) event.preventDefault();
    },
    { signal },
  );

  /** Two fingers on the trackpad of Safari. On a screen that is touched they are fingers, and this is only their echo. */
  let onTrackpad: Pick<Pair, 'view' | 'ground'> | null = null;
  const gesture = (event: Event): void => {
    // Otherwise it is the page what gets bigger
    event.preventDefault();
    if (fingers.size > 0 || !isOfTrackpad(event)) return;
    const { type, scale, rotation, clientX, clientY } = event;
    const { left, top } = canvas.getBoundingClientRect();
    const at =
      clientX === undefined || clientY === undefined
        ? middle()
        : { x: clientX - left, y: clientY - top };
    if (type === 'gesturestart') {
      onLeave();
      takeOver();
      onTrackpad = { view: goal, ground: groundUnder(goal, onScreen(at)) };
    } else if (type === 'gestureend') onTrackpad = null;
    else if (onTrackpad && scale > 0) {
      pinch(onTrackpad, { factor: 1 / scale, turned: (rotation * Math.PI) / 180, at });
    }
  };
  for (const name of ['gesturestart', 'gesturechange', 'gestureend']) {
    canvas.addEventListener(name, gesture, { signal, passive: false });
  }
  canvas.addEventListener(
    'keydown',
    (event) => {
      keys.add(event.key.toLowerCase());
      if (event.key.startsWith('Arrow')) event.preventDefault();
    },
    { signal },
  );
  canvas.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()), { signal });
  canvas.addEventListener(
    'blur',
    () => {
      keys.clear();
    },
    { signal },
  );

  const has = (...names: string[]) => names.some((name) => keys.has(name));
  function readKeys(elapsed: number): void {
    const step = elapsed * 620;
    const angle = elapsed * 1.8;
    // With Shift the arrows turn instead of moving, as in the other maps
    const arrow = (name: string, withShift: boolean) =>
      has(`arrow${name}`) && has('shift') === withShift;
    if (arrow('left', false) || has('a')) pan(step, 0);
    if (arrow('right', false) || has('d')) pan(-step, 0);
    if (arrow('up', false) || has('w')) pan(0, step);
    if (arrow('down', false) || has('s')) pan(0, -step);
    if (arrow('left', true) || has('q')) turn(angle, 0);
    if (arrow('right', true) || has('e')) turn(-angle, 0);
    if (arrow('down', true) || has('r')) turn(0, angle * 0.55);
    if (arrow('up', true) || has('f')) turn(0, -angle * 0.55);
    if (has('+', '=')) zoom(1 - elapsed * 1.6);
    if (has('-')) zoom(1 + elapsed * 1.6);
  }

  return {
    get view() {
      return view;
    },
    get isStill() {
      return flight === null && parts.every((part) => view[part] === goal[part]);
    },
    get isInHand() {
      return fingers.size > 0 ? !isPressing('touch') : performance.now() - handAt < afterHand;
    },
    steady(rearrange) {
      const point = [...fingers.values()][0] ?? middle();
      const before = onScreen(point);
      const [here, there] = [groundUnder(view, before), groundUnder(goal, before)];
      rearrange();
      const after = onScreen(point);
      view = holdGround(view, here, after);
      goal = holdGround(goal, there, after);
    },
    flyTo(to, atOnce = false) {
      // Once it lands the camera follows the goal: counted another way, it would go round the place to get there
      goal = byTheShortWay(view, to);
      if (atOnce || calm) {
        view = goal;
        going = still;
        flight = null;
      } else {
        flight = { from: view, to: goal, seconds: 0, total: flightSeconds(view, to), push: going };
      }
    },
    turn,
    comeTo(distance) {
      zoom(distance / goal.distance);
    },
    update(elapsed) {
      if (keys.size > 0) readKeys(elapsed);
      if (flight) {
        flight.seconds += elapsed;
        const progress = Math.min(1, flight.seconds / flight.total);
        const next = carryOn(
          flyBetween(flight.from, flight.to, progress),
          flight.push,
          flight.seconds,
          progress,
        );
        going = speedBetween(view, next, elapsed);
        view = next;
        if (progress === 1) {
          flight = null;
          going = still;
        }
        return true;
      }
      // In the hand it goes with it. Let go, it slows down by itself
      const amount = calm ? 1 : 1 - Math.exp(-elapsed * (fingers.size > 0 ? 34 : 12));
      const follow = (from: number, to: number) =>
        Math.abs(to - from) < 1e-4 ? to : from + (to - from) * amount;
      const next = {
        x: follow(view.x, goal.x),
        y: follow(view.y, goal.y),
        z: follow(view.z, goal.z),
        distance: follow(view.distance, goal.distance),
        azimuth: follow(view.azimuth, goal.azimuth),
        elevation: follow(view.elevation, goal.elevation),
      };
      const difference =
        Math.abs(next.x - view.x) +
        Math.abs(next.y - view.y) +
        Math.abs(next.z - view.z) +
        Math.abs(next.distance - view.distance) +
        Math.abs(next.azimuth - view.azimuth) +
        Math.abs(next.elevation - view.elevation);
      going = speedBetween(view, next, elapsed);
      view = next;
      return difference > 1e-5;
    },
    stop() {
      abort.abort();
    },
  };
}
