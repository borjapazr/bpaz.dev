import type { CameraView } from '@bpaz/map-data';

import { flightSeconds, flyBetween, keepInside } from '../domain/camera.ts';

export interface Helm {
  readonly view: CameraView;
  /** The camera is where it has to be. Until then, nobody else may correct it. */
  readonly isStill: boolean;
  flyTo(view: CameraView, atOnce?: boolean): void;
  /** Turns around what is in the centre, in radians. */
  readonly turn: (azimuth: number, elevation: number) => void;
  comeTo(distance: number): void;
  /** Moves the camera on. True while something is moving. */
  update(elapsed: number): boolean;
  stop(): void;
}

interface Options {
  readonly canvas: HTMLCanvasElement;
  readonly start: CameraView;
  readonly calm: boolean;
  /** A press without dragging. In pixels of the canvas. */
  readonly onPress: (x: number, y: number) => void;
  readonly onLeave: () => void;
}

const parts = ['x', 'y', 'z', 'distance', 'azimuth', 'elevation'] as const;

/** Moves like any map: drag, wheel, pinch, right button or two fingers to turn, and keyboard. */
export function createHelm({ canvas, start, calm, onPress, onLeave }: Options): Helm {
  const abort = new AbortController();
  const { signal } = abort;
  let view = start;
  let goal = start;
  let flight: { from: CameraView; to: CameraView; seconds: number; total: number } | null = null;
  const fingers = new Map<number, { x: number; y: number }>();
  const keys = new Set<string>();
  let travelled = 0;
  let turning = false;

  const change = (next: Partial<CameraView>): void => {
    flight = null;
    goal = keepInside({ ...goal, ...next });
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

  canvas.addEventListener(
    'pointerdown',
    (event) => {
      canvas.setPointerCapture(event.pointerId);
      fingers.set(event.pointerId, { x: event.offsetX, y: event.offsetY });
      turning = event.button === 2 || event.ctrlKey;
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
      const dx = now.x - before.x;
      const dy = now.y - before.y;
      travelled += Math.hypot(dx, dy);
      if (travelled > 5) onLeave();
      if (fingers.size === 2) {
        const other = [...fingers].find(([id]) => id !== event.pointerId)?.[1];
        if (other) {
          const gap = (point: { x: number; y: number }) =>
            Math.hypot(point.x - other.x, point.y - other.y);
          const angle = (point: { x: number; y: number }) =>
            Math.atan2(point.y - other.y, point.x - other.x);
          zoom(gap(before) / Math.max(1, gap(now)));
          change({
            azimuth: goal.azimuth + (angle(now) - angle(before)),
            elevation: goal.elevation + dy * 0.002,
          });
        }
      } else if (travelled > 5) {
        if (turning) turn(-dx * 0.006, dy * 0.004);
        else pan(dx, dy);
      }
      fingers.set(event.pointerId, now);
    },
    { signal },
  );
  const release = (event: PointerEvent): void => {
    if (event.type === 'pointerup' && fingers.size === 1 && travelled <= 5 && !turning) {
      onPress(event.offsetX, event.offsetY);
    }
    fingers.delete(event.pointerId);
  };
  canvas.addEventListener('pointerup', release, { signal });
  canvas.addEventListener('pointercancel', release, { signal });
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
      zoom(Math.exp(Math.max(-60, Math.min(60, event.deltaY)) * (event.ctrlKey ? 0.012 : 0.004)));
    },
    { signal, passive: false },
  );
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
    if (has('arrowleft', 'a')) pan(step, 0);
    if (has('arrowright', 'd')) pan(-step, 0);
    if (has('arrowup', 'w')) pan(0, step);
    if (has('arrowdown', 's')) pan(0, -step);
    if (has('q')) turn(angle, 0);
    if (has('e')) turn(-angle, 0);
    if (has('r')) turn(0, angle * 0.55);
    if (has('f')) turn(0, -angle * 0.55);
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
    flyTo(to, atOnce = false) {
      goal = to;
      if (atOnce || calm) {
        view = to;
        flight = null;
      } else {
        flight = { from: view, to, seconds: 0, total: flightSeconds(view, to) };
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
        view = flyBetween(flight.from, flight.to, progress);
        if (progress === 1) flight = null;
        return true;
      }
      const amount = calm ? 1 : 1 - Math.exp(-elapsed * 12);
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
      view = next;
      return difference > 1e-5;
    },
    stop() {
      abort.abort();
    },
  };
}
