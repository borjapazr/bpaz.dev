import { smoothstep } from '../entrance/timeline.ts';

/** The dinosaur of box of Vigo, in its planter, and how much bigger it is than its model. */
export const dinosetoPlace = { x: -13.42, y: 2.52, z: 55.95, turn: -0.74, size: 1 } as const;

const beats = {
  /** Something heavy, far away. Then closer. Then it was here all the time. */
  thumps: [0, 0.75, 1.5],
  wakes: 1.7,
  looks: 2.7,
  breathes: 3,
  roars: 3.7,
  ends: 5.9,
  sleeps: 9.5,
} as const;
export const { thumps } = beats;
export const roarsAt = beats.roars;
/** It is heard before its mouth is open: it growls while it breathes in. */
export const growlsAt = beats.breathes;
export const dinosetoTakes = 10.5;

export interface DinosetoPose {
  /** How much its neck turns towards whoever has woken it up: from 0 to 1. */
  readonly attention: number;
  /** How much the head goes up, before it comes down. */
  readonly rears: number;
  readonly jaw: number;
  /** The whole of it trembles, and leaves fall. */
  readonly trembles: number;
  readonly tail: number;
}

const during = (seconds: number, from: number, to: number, soft: number) =>
  smoothstep(from, from + soft, seconds) * (1 - smoothstep(to - soft, to, seconds));

const hedge: DinosetoPose = { attention: 0, rears: 0, jaw: 0, trembles: 0, tail: 0 };

export function dinosetoAt(seconds: number): DinosetoPose {
  // Also before anybody has touched it, which is a time without a number
  if (!(seconds >= 0 && seconds < dinosetoTakes)) return hedge;
  const roar = during(seconds, beats.roars, beats.ends, 0.28);
  const thump = beats.thumps.reduce<number>((most, at) => {
    const since = seconds - at;
    return since < 0 || since > 0.4 ? most : Math.max(most, (1 - since / 0.4) * 0.5);
  }, 0);
  return {
    attention: during(seconds, beats.wakes, beats.sleeps, 0.9),
    rears: during(seconds, beats.breathes, beats.roars + 0.25, 0.32) + roar * 0.3,
    jaw:
      roar * (0.9 + Math.sin(seconds * 38) * 0.1) +
      during(seconds, beats.breathes, beats.roars, 0.3) * 0.16,
    trembles: Math.max(thump, roar),
    tail: Math.sin(seconds * 2.6) * during(seconds, beats.wakes, beats.sleeps, 0.8),
  };
}
