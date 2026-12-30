import { type CameraView, fieldOfView } from '@bpaz/map-data';

import {
  byTheShortWay,
  carryOn,
  flightSeconds,
  flyBetween,
  groundUnder,
  holdGround,
  type OnScreen,
  speedBetween,
  turnTowards,
} from '../../domain/camera.ts';
import { createGrip, type Pair, type Relief } from '../../domain/grip.ts';
import { createHeldKeys } from '../../domain/held-keys.ts';
import { isTurning, readWheel, wantedTurn } from '../../domain/steering.ts';

export interface Helm {
  readonly view: CameraView;
  /** Where the camera is going. Once it stops, it is the same as `view`. */
  readonly goal: CameraView;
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
  /** How big it is on the page, always the one of now. */
  readonly size: { readonly width: number; readonly height: number; readonly screen: number };
  readonly start: CameraView;
  readonly calm: boolean;
  /** Where on the canvas is what the camera looks at. It is not the middle: the card covers a part. */
  readonly middle: () => Point;
  /** A press without dragging. In pixels of the canvas. */
  readonly onPress: (x: number, y: number) => void;
  readonly onLeave: () => void;
  readonly relief: Relief;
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
/** A key that is held goes faster and faster, up to this many times. */
const hurry = 2.4;

/** What the two fingers are doing, and where they came down. */
interface Two {
  readonly from: readonly [Point, Point];
  readonly pair: Pair;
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
function whatTheyDo([a, b]: Two['from'], one: Point, two: Point): Two['does'] {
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
  size,
  start,
  calm,
  middle,
  onPress,
  onLeave,
  relief,
}: Options): Helm {
  const abort = new AbortController();
  const { signal } = abort;
  const grip = createGrip(start, relief);
  let view = start;
  let flight: Flight | null = null;
  /** How fast each thing changes now, in a second. */
  let going = still;
  const fingers = new Map<number, { x: number; y: number }>();
  const keys = createHeldKeys();
  let travelled = 0;
  let turning = false;

  const onScreen = ({ x, y }: Point): OnScreen => {
    const { x: middleX, y: middleY } = middle();
    const unit = (2 * halfHeight) / size.screen;
    return { right: (x - middleX) * unit, up: (middleY - y) * unit };
  };
  /** From where the camera is, and not from where it was being taken. */
  const takeOver = (): void => {
    if (!flight) return;
    grip.begin(view);
    flight = null;
  };
  const pan = (dx: number, dy: number): void => {
    takeOver();
    const step = 1.08 / size.screen;
    grip.slide(-dx * step, (dy * step) / Math.max(0.35, Math.sin(grip.goal.elevation)));
  };
  const turn = (azimuth: number, elevation: number): void => {
    takeOver();
    grip.turn(azimuth, elevation);
  };
  const comeTo = (distance: number): void => {
    takeOver();
    grip.comeTo(distance);
  };
  const isPressing = (kind: string): boolean =>
    travelled <= (kind === 'touch' ? slack.touch : slack.mouse);

  let two: Two | null = null;
  let handAt = -Infinity;

  function usePair(): void {
    const [first, second] = [...fingers.values()];
    if (!first || !second) return;
    if (!two) {
      takeOver();
      const pair = grip.takeInTwo(onScreen(between(first, second)));
      two = { from: [first, second], pair, does: null };
    }
    two.does ??= whatTheyDo(two.from, first, second);
    if (!two.does) return;
    const [a, b] = two.from;
    if (two.does === 'tilt') {
      two.pair.tilt((between(first, second).y - between(a, b).y) * 0.005);
      return;
    }
    two.pair.pinch(
      onScreen(between(first, second)),
      gap(a, b) / Math.max(1, gap(first, second)),
      wantedTurn(turnTowards(slope(a, b), slope(first, second))),
    );
  }

  canvas.addEventListener(
    'pointerdown',
    (event) => {
      canvas.setPointerCapture(event.pointerId);
      // The first finger of a touch: if any other was left behind, it is not there any more
      if (event.isPrimary) fingers.clear();
      fingers.set(event.pointerId, { x: event.offsetX, y: event.offsetY });
      turning = isTurning(event);
      // A map that is still going stops under the hand, as anything else
      grip.stop();
      two = null;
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
      else {
        takeOver();
        grip.drag(onScreen(now), event.timeStamp);
      }
    },
    { signal },
  );
  const release = (event: PointerEvent): void => {
    // Before anything else: if what is pressed fails, the finger is gone all the same
    if (!fingers.delete(event.pointerId)) return;
    const isLast = fingers.size === 0;
    two = null;
    if (isLast && event.type === 'pointerup' && !calm) grip.letGo(event.timeStamp);
    else grip.stop();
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
      grip.comeCloser(point, move.factor, event.timeStamp);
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
  let onTrackpad: Pair | null = null;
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
      onTrackpad = grip.takeInTwo(onScreen(at));
    } else if (type === 'gestureend') onTrackpad = null;
    else if (onTrackpad && scale > 0) {
      onTrackpad.pinch(onScreen(at), 1 / scale, wantedTurn((rotation * Math.PI) / 180));
    }
  };
  for (const name of ['gesturestart', 'gesturechange', 'gestureend']) {
    canvas.addEventListener(name, gesture, { signal, passive: false });
  }
  canvas.addEventListener(
    'keydown',
    (event) => {
      keys.press(event.key);
      if (event.key.startsWith('Arrow')) event.preventDefault();
    },
    { signal },
  );
  canvas.addEventListener(
    'keyup',
    (event) => {
      keys.release(event.key);
    },
    { signal },
  );
  canvas.addEventListener(
    'blur',
    () => {
      keys.forget();
    },
    { signal },
  );

  const { has } = keys;
  let pressed = 0;
  function readKeys(elapsed: number): void {
    pressed += elapsed;
    const step = elapsed * 620 * Math.min(hurry, 1 + Math.max(0, pressed - 0.4));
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
    if (has('+', '=')) comeTo(grip.goal.distance * (1 - elapsed * 1.6));
    if (has('-')) comeTo(grip.goal.distance * (1 + elapsed * 1.6));
    keys.read();
  }

  return {
    get view() {
      return view;
    },
    get goal() {
      return grip.goal;
    },
    get isStill() {
      return !flight && !grip.isSwinging && parts.every((part) => view[part] === grip.goal[part]);
    },
    get isInHand() {
      if (fingers.size > 0) return !isPressing('touch');
      return grip.isSwinging || performance.now() - handAt < afterHand;
    },
    steady(rearrange) {
      const point = [...fingers.values()][0] ?? middle();
      const before = onScreen(point);
      const here = groundUnder(view, before);
      rearrange();
      const after = onScreen(point);
      view = holdGround(view, here, after);
      grip.shift(before, after);
    },
    flyTo(to, atOnce = false) {
      // Once it lands the camera follows the goal: counted another way, it would go round the place to get there
      const goal = byTheShortWay(view, to);
      grip.begin(goal);
      if (atOnce || calm) {
        view = goal;
        going = still;
        flight = null;
      } else {
        flight = { from: view, to: goal, seconds: 0, total: flightSeconds(view, to), push: going };
      }
    },
    turn,
    comeTo,
    update(elapsed) {
      if (keys.isAny) readKeys(elapsed);
      else pressed = 0;
      grip.swingOn(elapsed);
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
      const amount = calm
        ? 1
        : 1 - Math.exp(-elapsed * (fingers.size > 0 || grip.isSwinging ? 34 : 12));
      const follow = (from: number, to: number) =>
        Math.abs(to - from) < 1e-4 ? to : from + (to - from) * amount;
      const { goal } = grip;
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
