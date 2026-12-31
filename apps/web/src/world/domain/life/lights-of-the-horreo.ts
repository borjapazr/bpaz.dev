import type { Point3 } from '../camera.ts';

/**
 * The hórreo keeps open source, and that is why it blinks: between its boards there are small lights of colours, and each
 * one comes on and goes out when it wants, little by little. A wall that blinks at once hurts. Here is where each one is
 * and how lit it is, and `scene/life/lights-of-the-horreo.ts` draws them.
 */

/** The middle of the hórreo, on the map, and towards where its long walls go. */
const middle = { x: 66.2, z: -13 } as const;
const turn = Math.atan2(0.58, 3.58);
const along = { x: Math.cos(turn), z: -Math.sin(turn) } as const;
const outwards = { x: Math.sin(turn), z: Math.cos(turn) } as const;
/** From the middle to in front of the boards. */
const wall = 0.535;
/** Between one pillar and the next there is a wall of boards. Across each one there are beams, and here is what they leave. */
const boards = [
  [-1.58, -0.74],
  [-0.44, 0.44],
  [0.74, 1.58],
] as const;
const heights = [5.75, 5.95, 6.17] as const;
const onEach = 5;
/** Not all of them have a light: with a gap here and there it is a wall with lights, and not a sign. */
const gaps = 0.2;

/** Green, amber and blue as at the beginning, with a coral one now and then. */
export const inks = ['#5fe08a', '#ffb24a', '#58b6ff', '#ff7a68'] as const;

/** Always the same number for the same question, from 0 to 1. */
function chance(one: number, other: number): number {
  const seed = Math.sin(one * 127.1 + other * 311.7) * 43_758.545_3;
  return seed - Math.floor(seed);
}

export interface Light extends Point3 {
  /** Towards where it looks. */
  readonly outwards: { readonly x: number; readonly z: number };
  readonly ink: (typeof inks)[number];
  /** How long it takes to make up its mind, in seconds, and where it is when somebody arrives. */
  readonly turn: number;
  readonly from: number;
}

export const lights: readonly Light[] = [1, -1].flatMap((side) =>
  heights.flatMap((y, height) =>
    boards.flatMap(([from, to], board) =>
      Array.from({ length: onEach }, (_, index) => {
        const own = side * 40 + height * 17 + board * onEach + index;
        const far = from + ((to - from) * index) / (onEach - 1);
        const luck = chance(own, 1);
        if (chance(own, 4) < gaps) return null;
        return {
          x: middle.x + along.x * far + outwards.x * wall * side,
          y,
          z: middle.z + along.z * far + outwards.z * wall * side,
          outwards: { x: outwards.x * side, z: outwards.z * side },
          // Never two of the same colour together, and the coral one is the odd one out
          ink: luck > 0.9 ? inks[3] : (inks[(index + height + board) % 3] ?? inks[0]),
          turn: 3.4 + chance(own, 2) * 4.2,
          from: chance(own, 3) * 40,
        };
      }).filter((light) => light !== null),
    ),
  ),
);

/** Where its sound comes from. */
export const horreoLights: Point3 = { x: middle.x, y: 5.98, z: middle.z };

/** What is left of one that is out: its glass is still there. */
const ember = 0.12;
/** More are on than out. */
const mostlyOn = 0.62;
/** What part of its turn it takes to change. */
const changes = 0.42;

const isOn = (light: number, turnNumber: number) => chance(light * 3.7 + 5, turnNumber) < mostlyOn;

/** How lit one of them is, from `ember` to 1. It goes from one to the other as something that breathes. */
export function glowOf(index: number, seconds: number): number {
  const light = lights[index];
  if (!light) return ember;
  const now = seconds / light.turn + light.from;
  const [turnNumber, part] = [Math.floor(now), now - Math.floor(now)];
  const [before, after] = [isOn(index, turnNumber), isOn(index, turnNumber + 1)];
  const changed = Math.min(1, Math.max(0, (part - 1 + changes) / changes));
  const amount = changed * changed * (3 - 2 * changed);
  const lit = (before ? 1 - amount : 0) + (after ? amount : 0);
  return ember + (1 - ember) * lit;
}

/** How many times it has made up its mind, a bit after it has begun to change: that is when it is seen. */
const turnAt = ({ turn: takes, from }: Light, seconds: number) =>
  Math.floor(seconds / takes + from + changes * 0.7);

/** The ones that begin to come on between two moments: some of them say it, very softly. */
export function comingOnBetween(from: number, to: number, tell: (light: number) => void): void {
  for (const [index, light] of lights.entries()) {
    const turnNumber = turnAt(light, to);
    if (turnNumber === turnAt(light, from)) continue;
    if (isOn(index, turnNumber) && !isOn(index, turnNumber - 1)) tell(index);
  }
}
