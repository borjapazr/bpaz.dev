import type { Point3 } from '../camera.ts';
import { smoothstep } from '../entrance/timeline.ts';
import { smoothRoute } from './smooth-route.ts';

/** Where the four bikes lie, next to the gate of the hillfort, and which way each one fell. */
export const parkedBikes = [
  { x: -23.35, y: 4.16, z: 20.25, turn: 0.5, falls: 1 },
  { x: -22.1, y: 4.17, z: 20.05, turn: 2.5, falls: -1 },
  { x: -22.95, y: 4.15, z: 21.45, turn: -0.5, falls: -1 },
  { x: -21.55, y: 4.16, z: 21.35, turn: 1.3, falls: 1 },
] as const;
export const bikesPlace: Point3 = { x: -22.5, y: 4.4, z: 20.8 };

/** Over the meadow, up at the river, round the lighthouse and back home. */
const way = smoothRoute(
  [
    [-22.5, 4.17, 20.8],
    [-21.6, 4.2, 23],
    [-21.4, 4.9, 26],
    [-21, 7, 30],
    [-24, 10, 35],
    [-33, 13.4, 38],
    [-50, 15.6, 30],
    [-67, 15.8, 14],
    [-62, 15, -4],
    [-46, 12.6, -7],
    [-32, 9.8, 3],
    [-25.5, 6.6, 12.5],
    [-23, 4.3, 18.2],
  ],
  true,
);

const cruise = 9.5;
/** Seconds: they get on, they set off, and at the end the bikes fall where they were. */
const getsOn = 1.3;
const starts = 2.4;
const getsOff = 1.1;
/** Metres between one and the next. */
const apart = 2.3;

export interface BikePose extends Point3 {
  readonly turn: number;
  readonly climb: number;
  /** To the side of the curve. */
  readonly lean: number;
  /** From 0, on the ground, to 1, on its wheels. */
  readonly stands: number;
  /** How much of its rider there is. */
  readonly rider: number;
  readonly metres: number;
}

/** Metres since they set off: slowly at first, and at the end they brake. */
function metresAt(seconds: number): number {
  if (seconds <= 0) return 0;
  return seconds < starts
    ? (cruise * seconds ** 2) / (2 * starts)
    : cruise * (seconds - starts / 2);
}

const rides = way.length + parkedBikes.length * apart;
export const flightTakes = getsOn + starts / 2 + rides / cruise + getsOff;

const turnBetween = (from: number, to: number) =>
  Math.atan2(Math.sin(to - from), Math.cos(to - from));

/** One of the four, so many seconds after somebody touched them. Null when it is lying on the grass. */
export function bikeAt(seconds: number, index: number): BikePose | null {
  const home = parkedBikes[index];
  if (!home || seconds < 0 || seconds > flightTakes) return null;
  const metres = Math.min(way.length, Math.max(0, metresAt(seconds - getsOn) - index * apart));
  const here = way.at(metres);
  // From where it fell to the way, and from the way to where it falls
  const away = smoothstep(0, 5, metres) * (1 - smoothstep(way.length - 7, way.length, metres));
  const up =
    smoothstep(0.1, 0.8, seconds) * (1 - smoothstep(flightTakes - 0.75, flightTakes, seconds));
  const [before, after] = [way.at(metres - 2.5).turn, way.at(metres + 2.5).turn];
  const flies = smoothstep(6, 9, here.y);
  const sways = Math.sin(seconds * 1.6 + index * 1.7) * 0.22 * flies;
  return {
    x: home.x + (here.x - home.x) * away,
    y: home.y + (here.y - home.y) * away + sways,
    z: home.z + (here.z - home.z) * away,
    turn: home.turn + turnBetween(home.turn, here.turn) * away,
    climb: here.climb * away * 0.8,
    lean: Math.max(-0.5, Math.min(0.5, turnBetween(before, after) * 0.9)) * away,
    stands: up,
    rider:
      smoothstep(0.55, 1.2, seconds) *
      (1 - smoothstep(flightTakes - 1, flightTakes - 0.5, seconds)),
    metres,
  };
}
