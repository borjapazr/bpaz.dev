import type { Point3 } from '../camera.ts';
import { smoothstep } from '../entrance/timeline.ts';
import type { Glance } from './greeting.ts';
import { handUp } from './greeting.ts';
import { mixPoses, type Pose, type Stance } from './pose.ts';
import type { Visitor } from './shed.ts';

export const hairdresserTall = 1.24;
/** The pavement of the salon, and how it is turned: `art/pieces/village.py` says so. */
const pavement = 4.761;
export const chair: Point3 & { readonly turn: number } = {
  x: 40.36,
  y: pavement,
  z: -22.66,
  turn: -0.12,
};
const door: Point3 & { readonly turn: number } = { x: 39.2, y: pavement, z: -23.36, turn: -0.12 };

export type Shift = 'cuts' | 'waits' | 'closed';

/** She opens at half past nine, and closes to have lunch. When it rains, nobody has a haircut outside. */
export function shiftAt(hour: number, rain: number): Shift {
  if (hour < 9.5 || hour >= 20.5) return 'closed';
  return rain > 0.3 || (hour >= 13.5 && hour < 15.5) ? 'waits' : 'cuts';
}

export interface Hairdresser extends Stance {
  /** From 0, shut, to 1: the scissors. */
  readonly snip: number;
  readonly hasTools: boolean;
}

/** Up, in front of her: the hair of who sits is as high as her own. */
const combing: Pose = {
  left: [0.1, 1.6, 0.62, 0.36],
  right: [0.16, 1.4, 0.78, 0.42],
  crouch: 0.04,
  lean: 0.09,
  yaw: 0,
  pitch: -0.26,
};
const looking: Pose = {
  left: [0.2, 0.2, 1.5, 0.5],
  right: [0.16, 0.12, 0.5, 0.1],
  crouch: 0,
  lean: -0.05,
  yaw: 0.05,
  pitch: -0.08,
};
/** One hand over the other in front of her, as whoever waits at their own door. Both have to be seen. */
const waiting: Pose = {
  left: [0.3, 0.3, 1.12, 0.86],
  right: [0.3, 0.36, 1.2, 0.86],
  crouch: 0,
  lean: 0,
  yaw: 0,
  pitch: 0.02,
};

const takes = 34;
/** Where she is round the chair at each moment: 0 is behind it, and the other ones are its sides. */
const turns: readonly (readonly [at: number, angle: number, far: number])[] = [
  [0, 0.35, 0.44],
  [8.5, 0.25, 0.44],
  [10, -0.95, 0.46],
  [17, -0.8, 0.46],
  [18.6, 0.05, 0.46],
  [20.2, 0.05, 0.62],
  [23.6, 0.05, 0.62],
  [25, 0.85, 0.46],
  [32.4, 0.7, 0.46],
  [takes, 0.35, 0.44],
];

const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;

function cuttingAt(seconds: number): Hairdresser {
  const time = ((seconds % takes) + takes) % takes;
  const next = Math.max(
    1,
    turns.findIndex(([at]) => at > time),
  );
  const [from, to] = [turns[next - 1] ?? turns[0], turns[next] ?? turns[0]];
  if (!from || !to) throw new Error('She has nowhere to be');
  const part = smoothstep(0, 1, (time - from[0]) / (to[0] - from[0]));
  const [angle, far] = [mix(from[1], to[1], part), mix(from[2], to[2], part)];
  // Behind the chair is where its back is
  const way = chair.turn + Math.PI + angle;
  const isMoving = Math.abs(to[1] - from[1]) > 0.5 || Math.abs(to[2] - from[2]) > 0.1;
  const looks = smoothstep(19.4, 20.2, time) * (1 - smoothstep(23.4, 24.4, time));
  // The comb goes down through the hair, and at its end the scissors close three times
  const stroke = (time * 0.46) % 1;
  const down = smoothstep(0, 0.55, stroke) * (1 - smoothstep(0.88, 1, stroke));
  const cuts = smoothstep(0.52, 0.58, stroke) * (1 - smoothstep(0.86, 0.9, stroke));
  const hands: Pose = {
    ...combing,
    left: [0.1, 1.74 - down * 0.3, 0.62 - down * 0.06, 0.36],
    right: [0.16, 1.4 + cuts * 0.08, 0.78, 0.42 + cuts * 0.1],
    yaw: Math.sin(time * 0.6) * 0.06,
  };
  return {
    x: chair.x + Math.sin(way) * far * hairdresserTall,
    y: pavement,
    z: chair.z + Math.cos(way) * far * hairdresserTall,
    up: 0,
    turn: way + Math.PI,
    pose: mixPoses(hands, looking, looks),
    stride: isMoving ? part * Math.PI * 2 : 0,
    effort: isMoving ? 0.3 * Math.sin(part * Math.PI) : 0,
    snip: cuts * (0.5 + 0.5 * Math.sin(time * 24)),
    hasTools: true,
  };
}

function waitingAt(seconds: number): Hairdresser {
  return {
    ...door,
    up: 0,
    pose: {
      ...waiting,
      yaw: Math.sin(seconds * 0.24) * 0.5,
      pitch: 0.02 + Math.sin(seconds * 0.9) * 0.012,
    },
    stride: 0,
    effort: 0,
    snip: 0,
    hasTools: false,
  };
}

export function hairdresserAt(shift: Shift, seconds: number): Hairdresser | null {
  if (shift === 'closed') return null;
  return shift === 'cuts' ? cuttingAt(seconds) : waitingAt(seconds);
}

const near = 13;
const helloTakes = 4;

/** She looks at who comes, and says hello to who touches her: with the comb in her hand. */
export function welcomes(
  her: Hairdresser,
  { glance, away, sinceTouched }: Visitor,
  seconds: number,
): Hairdresser {
  const stops =
    smoothstep(0, 0.35, sinceTouched) *
    (1 - smoothstep(helloTakes - 0.6, helloTakes, sinceTouched));
  // While she cuts, only a look now and then: there is an ear in the middle
  const glances = away < near ? smoothstep(0.55, 0.85, Math.sin(seconds * 0.42)) * 0.8 : 0;
  const isFree = her.hasTools ? glances : Math.min(1, glances + (away < near ? 0.75 : 0));
  const looks = Math.max(stops, isFree);
  const up = handUp(sinceTouched + 0.35) * stops;
  const pose: Pose = {
    ...her.pose,
    left: [
      mix(her.pose.left[0], 0.14 + up * 2.05, stops),
      mix(her.pose.left[1], 0.1, stops),
      mix(her.pose.left[2], 0.4, stops),
      mix(her.pose.left[3], up * (-0.35 + Math.sin(seconds * 8.5) * 0.32), stops),
    ],
    yaw: mix(her.pose.yaw, glance.yaw, looks),
    pitch: mix(her.pose.pitch, glance.pitch, looks),
  };
  return { ...her, pose, effort: her.effort * (1 - stops), snip: her.snip * (1 - stops) };
}

/** Who sits does not move: only what a comb pulls, and she looks at who has come out of politeness. */
export function customerLooks(seconds: number, { glance, away }: Visitor): Glance {
  const curious = away < near ? smoothstep(0.6, 0.9, Math.sin(seconds * 0.31 + 2)) * 0.6 : 0;
  return {
    yaw: mix(Math.sin(seconds * 0.5) * 0.05, glance.yaw, curious),
    pitch: mix(-0.06 + Math.sin(seconds * 2.9) * 0.015, glance.pitch, curious),
  };
}
