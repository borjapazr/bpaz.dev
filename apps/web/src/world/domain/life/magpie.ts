import { smoothstep } from '../entrance/timeline.ts';

/** What a magpie does when she has nothing to do, from the top of what she stands on. */
export interface IdlePose {
  /** How much the whole of her turns, and how much she bends to what is under her. */
  readonly turn: number;
  readonly bows: number;
  /** Where she looks, from where her body does: to the side, up, and with her head to a side. */
  readonly yaw: number;
  readonly pitch: number;
  readonly roll: number;
}

/** A bird does not turn her head: it is here, and then it is there. */
const glances = [
  [0, 0, 0, 0],
  [1.1, 0.85, 0.12, 0],
  [2.2, -0.35, -0.05, 0.3],
  [3.1, -1.05, 0.16, 0],
  [4.7, 0.2, -0.12, -0.34],
  [5.5, 0.62, 0.3, 0],
  [6.9, 0, 0, 0],
  [9.8, -0.7, 0.1, 0.22],
  [10.9, 0.45, 0.05, 0],
  [12.1, 0, 0.1, -0.3],
] as const;
const glance = 0.11;

/** Somebody goes by under her, and she bends to see who it is. A hop would be a fall. */
const looksDown = { at: 7.5, for: 1.1, much: 0.42 } as const;
/** Her tail goes up and down, as theirs does each time that they change their mind. */
const flicks = [2.3, 9.1, 12.9] as const;
/** And then the same again: nobody stays long enough to notice. */
export const idleTakes = 14;

export function idleAt(seconds: number): IdlePose {
  const now = ((seconds % idleTakes) + idleTakes) % idleTakes;
  let next = glances.findIndex(([at]) => at > now);
  if (next === -1) next = glances.length;
  const [at = 0, yaw = 0, pitch = 0, roll = 0] = glances[next - 1] ?? [];
  const [, yawBefore = 0, pitchBefore = 0, rollBefore = 0] = glances.at(next - 2) ?? [];
  const turned = smoothstep(0, glance, now - at);
  const mix = (from: number, to: number) => from + (to - from) * turned;

  const since = now - looksDown.at;
  const down =
    smoothstep(0, 0.14, since) * (1 - smoothstep(looksDown.for, looksDown.for + 0.24, since));
  const wags = flicks.reduce((sum, flick) => {
    const later = now - flick;
    return later > 0 ? sum + Math.sin(later * 21) * Math.exp(-later * 5) * 0.16 : sum;
  }, 0);
  return {
    turn: Math.sin(seconds * 0.23) * 0.2,
    bows: down * looksDown.much + wags,
    yaw: mix(yawBefore, yaw) * (1 - down * 0.6),
    pitch: mix(pitchBefore, pitch) - down * 0.3,
    roll: mix(rollBefore, roll),
  };
}

/**
 * She has seen something: she leaves what she was doing and looks at it, as `ready` goes from 0 to 1. And with
 * `crouch` she bends her legs, which is how a bird jumps.
 */
export function readyFrom(own: IdlePose, ready: number, crouch: number): IdlePose {
  const left = 1 - ready;
  return {
    turn: own.turn * left,
    bows: own.bows * left + crouch * 0.34,
    yaw: own.yaw * left + 0.5 * ready * (1 - crouch),
    pitch: own.pitch * left + 0.16 * ready + 0.3 * crouch,
    roll: own.roll * left + 0.26 * ready * (1 - crouch),
  };
}

/** Beats of her wings in a second. */
const beats = 4.4;
/** Half a beat after this they are down: a flight begins with her wings up. */
export const wingsUp = 0.25 / beats;

export interface WingPose {
  /** How much each part is over the line of her shoulders, in radians: the arm, and the hand from it. */
  readonly arm: number;
  readonly hand: number;
  /** How much the hand folds back, when it comes up and wants no air. */
  readonly folds: number;
}

/**
 * She beats her wings, and every now and then she lets herself go. The hand goes after the arm, as an oar in
 * water. With all her `effort`, when she leaves or brakes, there is no rest and each beat is a big one.
 */
export function wingsAt(seconds: number, effort = 0): WingPose {
  const works = Math.max(effort, smoothstep(-0.5, -0.1, Math.sin(seconds * 1.7)));
  const turn = seconds * beats * Math.PI * 2;
  const [arm, hand] = [Math.sin(turn), Math.sin(turn - 1.1)];
  return {
    arm: 0.14 + arm * (0.62 + 0.34 * effort) * works,
    hand: 0.04 + hand * 0.52 * works,
    folds: Math.max(0, Math.cos(turn - 0.4)) * 0.42 * works,
  };
}
