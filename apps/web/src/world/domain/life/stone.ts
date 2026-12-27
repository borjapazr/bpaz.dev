import type { Point3 } from '../camera.ts';
import {
  add,
  between,
  cross,
  dot,
  join,
  lengthOf,
  likeness,
  mix,
  rotate,
  scale,
  type Turn,
  turnAround,
  undo,
} from '../vector.ts';

export interface Pose {
  readonly at: Point3;
  readonly turn: Turn;
}

/** A stone that stands on its foot, which is its origin. In metres. */
export interface StoneShape {
  readonly width: number;
  readonly height: number;
  /** What can touch the ground. */
  readonly corners: readonly Point3[];
}

export type StoneState = 'standing' | 'falling' | 'rising';

export interface Stone {
  readonly state: StoneState;
  readonly pose: Pose;
  /** Whether there is something new to draw. */
  readonly isMoving: boolean;
  /** From where it is pushed and towards where. Nobody can while it stands up. */
  push(at: Point3, way: Point3): boolean;
  /** Another one has been pushed near it. */
  tremble(amount: number): void;
  /** How hard it has hit the ground meanwhile, in metres per second. */
  move(elapsed: number): number;
}

const gravity = 12.5;
const airDrag = 0.08;
const spinDrag = 0.55;
/** Granite hardly bounces, and it does not slide far. */
const bounce = 0.16;
const friction = 0.72;
const pushSpeed = 4.2;
const pushLift = 0.5;
/** The sums go in small steps, or a corner would be deep in the ground before anybody noticed. */
const stepLength = 1 / 240;
const mostSteps = 48;
/** Still for this long, or after so many seconds whatever happens, it stands up. */
const rest = 2.4;
const patience = 14;
const secondsToRise = 1.7;
const riseHeight = 2.6;
/** It trembles round the back edge of its foot. */
const heel = -0.6;

const clamp = (value: number, least: number, most: number) =>
  Math.min(most, Math.max(least, value));
const soften = (amount: number) => amount * amount * (3 - 2 * amount);

/** What sticks out the most, in front and behind: whatever it falls on, it is one of these. */
export function cornersOf(points: readonly Point3[], ways = 14): Point3[] {
  const corners = new Set<Point3>();
  for (const side of [-0.5, 0.5]) {
    for (let index = 0; index < ways; index++) {
      const angle = (index / ways) * Math.PI * 2;
      const way = { x: Math.cos(angle), y: Math.sin(angle), z: side };
      let farthest: Point3 | null = null;
      for (const point of points) {
        if (!farthest || dot(point, way) > dot(farthest, way)) farthest = point;
      }
      if (farthest) corners.add(farthest);
    }
  }
  return [...corners];
}

/** How steep the ground is: where it looks, as a direction. */
function slopeAt(heightAt: (x: number, z: number) => number, x: number, z: number): Point3 {
  const reach = 0.35;
  const slope = {
    x: heightAt(x - reach, z) - heightAt(x + reach, z),
    y: 2 * reach,
    z: heightAt(x, z - reach) - heightAt(x, z + reach),
  };
  return scale(slope, 1 / lengthOf(slope));
}

/**
 * One of the stones of the name. Somebody pushes it, it falls as a stone does, against the real ground,
 * and when nobody looks any more it stands up again.
 */
export function createStone(
  { width, height, corners }: StoneShape,
  home: Pose,
  heightAt: (x: number, z: number) => number,
): Stone {
  const middle: Point3 = { x: 0, y: height / 2, z: 0 };
  const fromMiddle = corners.map((corner) => add(corner, middle, -1));
  const thickness = 1.2;
  const inertia = {
    x: (height ** 2 + thickness) / 12,
    y: (width ** 2 + thickness) / 12,
    z: (width ** 2 + height ** 2) / 12,
  };

  let state: StoneState = 'standing';
  let pose = home;
  // Standing: how much it leans, and how fast
  let lean = 0;
  let leanSpeed = 0;
  // Falling
  let centre = home.at;
  let turn = home.turn;
  let speed: Point3 = { x: 0, y: 0, z: 0 };
  let spin: Point3 = { x: 0, y: 0, z: 0 };
  /** Its foot is under the ground: it comes out little by little, not all at once. */
  let sunk = 0;
  let seconds = 0;
  let still = 0;
  let isStill = false;
  let sinceSeen = 0;
  let seen: Pose | null = null;
  let fallen = home;

  /** What a blow at a point, counted from the middle, does to the spin. */
  function spinOf(arm: Point3, blow: Point3): Point3 {
    const local = rotate(undo(turn), cross(arm, blow));
    return rotate(turn, {
      x: local.x / inertia.x,
      y: local.y / inertia.y,
      z: local.z / inertia.z,
    });
  }
  function hit(arm: Point3, blow: Point3): void {
    speed = add(speed, blow);
    spin = add(spin, spinOf(arm, blow));
  }
  /** How hard it is to move a point in a direction, against its whole weight. */
  const stubbornness = (arm: Point3, way: Point3) => 1 + dot(cross(spinOf(arm, way), arm), way);

  function step(elapsed: number): number {
    speed = scale(add(speed, { x: 0, y: -gravity, z: 0 }, elapsed), 1 - airDrag * elapsed);
    spin = scale(spin, 1 - spinDrag * elapsed);
    let hardest = 0;
    let wayOut: Point3 = { x: 0, y: 0, z: 0 };
    for (const corner of fromMiddle) {
      const arm = rotate(turn, corner);
      const x = centre.x + arm.x;
      const z = centre.z + arm.z;
      const depth = heightAt(x, z) - sunk - (centre.y + arm.y);
      if (depth <= 0) continue;
      const up = slopeAt(heightAt, x, z);
      const inwards = dot(add(cross(spin, arm), speed), up);
      if (inwards < 0 || depth > 0.04) {
        const back = inwards < -1.6 ? bounce : 0;
        const blow =
          Math.max(0, -(1 + back) * inwards + Math.min(1.6, depth * 7)) / stubbornness(arm, up);
        if (blow > 0) {
          hit(arm, scale(up, blow));
          hardest = Math.max(hardest, -inwards);
          const now = add(cross(spin, arm), speed);
          const sliding = add(now, up, -dot(now, up));
          const fast = lengthOf(sliding);
          if (fast > 1e-4) {
            const way = scale(sliding, 1 / fast);
            hit(arm, scale(way, -Math.min(fast / stubbornness(arm, way), blow * friction)));
          }
        }
      }
      if (depth * up.y > lengthOf(wayOut)) wayOut = scale(up, depth * up.y);
    }
    centre = add(add(centre, speed, elapsed), wayOut, 0.12);
    const fast = lengthOf(spin);
    if (fast > 1e-5) turn = join(turnAround(scale(spin, 1 / fast), fast * elapsed), turn);
    return hardest;
  }

  function stand(elapsed: number): void {
    leanSpeed += (-lean * 60 - leanSpeed * 3.2) * elapsed;
    lean += leanSpeed * elapsed;
    if (Math.abs(lean) + Math.abs(leanSpeed) < 1e-4) {
      lean = 0;
      leanSpeed = 0;
    }
    const tilt = turnAround({ x: 1, y: 0, z: 0 }, lean);
    const foot = add({ x: 0, y: 0, z: heel }, rotate(tilt, { x: 0, y: 0, z: -heel }));
    pose =
      lean === 0
        ? home
        : { at: add(home.at, rotate(home.turn, foot)), turn: join(home.turn, tilt) };
  }

  function fall(elapsed: number): number {
    let hardest = 0;
    sunk *= Math.exp(-elapsed * 5);
    if (!isStill) {
      const steps = clamp(Math.ceil(elapsed / stepLength), 1, mostSteps);
      for (let count = 0; count < steps; count++) {
        hardest = Math.max(hardest, step(Math.min(stepLength, elapsed / steps)));
      }
    }
    seconds += elapsed;
    sinceSeen += elapsed;
    if (sinceSeen > 0.35) {
      sinceSeen = 0;
      if (seen) {
        const moved = lengthOf(add(centre, seen.at, -1)) + (1 - likeness(turn, seen.turn)) * 30;
        isStill = moved < 0.035 && seconds > 1.2;
      }
      seen = { at: centre, turn };
    }
    still = isStill ? still + elapsed : 0;
    pose = { at: add(centre, rotate(turn, middle), -1), turn };
    if (still > rest || seconds > patience) {
      state = 'rising';
      seconds = 0;
      fallen = pose;
    }
    return hardest;
  }

  function rise(elapsed: number): void {
    seconds += elapsed;
    const amount = Math.min(1, seconds / secondsToRise);
    const eased = soften(amount);
    const at = mix(fallen.at, home.at, eased);
    pose = {
      at: { ...at, y: at.y + Math.sin(Math.min(1, amount * 1.02) * Math.PI) * riseHeight },
      turn: between(fallen.turn, home.turn, Math.min(1, eased * 1.15)),
    };
    if (amount < 1) return;
    state = 'standing';
    pose = home;
    lean = 0;
    // It settles, as whoever sits down
    leanSpeed = -0.12;
  }

  return {
    get state() {
      return state;
    },
    get pose() {
      return pose;
    },
    get isMoving() {
      return state === 'falling' ? !isStill : state === 'rising' || lean !== 0 || leanSpeed !== 0;
    },
    push(at, way) {
      if (state === 'rising') return false;
      if (state === 'standing') {
        ({ turn } = home);
        centre = add(home.at, rotate(turn, middle));
        speed = { x: 0, y: 0, z: 0 };
        spin = { x: 0, y: 0, z: 0 };
        const deepest = fromMiddle.reduce((most, corner) => {
          const { x, y, z } = add(centre, rotate(turn, corner));
          return Math.max(most, heightAt(x, z) - y);
        }, 0);
        sunk = deepest + 0.02;
        lean = 0;
        leanSpeed = 0;
      }
      state = 'falling';
      seconds = 0;
      still = 0;
      isStill = false;
      sinceSeen = 0;
      seen = null;
      const flat = Math.hypot(way.x, way.z) || 1;
      const arm = add(at, centre, -1);
      hit(
        {
          x: clamp(arm.x, -width * 0.4, width * 0.4),
          y: clamp(arm.y, 1.1, 2.2),
          z: arm.z,
        },
        { x: (way.x / flat) * pushSpeed, y: pushLift, z: (way.z / flat) * pushSpeed },
      );
      return true;
    },
    tremble(amount) {
      if (state === 'standing') leanSpeed -= amount;
    },
    move(elapsed) {
      if (state === 'falling') return fall(elapsed);
      if (state === 'rising') rise(elapsed);
      else if (lean !== 0 || leanSpeed !== 0) stand(elapsed);
      return 0;
    },
  };
}
