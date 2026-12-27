import { smoothstep } from '../entrance/timeline.ts';
import { mixPoses, type Pose } from './pose.ts';

/** On the beach by the lighthouse, on one leg, on a post. He has been there since the tide went out. */
export const post = { x: -43.75, y: 1.75, z: -5.55, turn: -0.35 } as const;
export const fighterTall = 1.1;

const beats = { gathers: 0.5, kicks: 0.78, holds: 1.35, lands: 1.75, bows: 2.6, up: 3.7 } as const;
export const kickTakes = 5;
/** When the foot goes through the air. */
export const kickAt = beats.kicks;

const crane: Pose = {
  left: [1.75, 0.15, 0.55, 0.75],
  right: [1.75, 0.15, 0.55, 0.75],
  crouch: 0.05,
  legs: [1.35, 1.75, 0.05, 0.1],
  lean: 0.02,
  yaw: 0,
  pitch: 0,
};
const gathered: Pose = { ...crane, crouch: 0.4, legs: [1.1, 1.9, 0.4, 0.8], lean: 0.18 };
/** The other leg: that is the whole secret. */
const kick: Pose = {
  left: [1.2, -0.3, 0.5, 0.4],
  right: [1.5, 0.2, 0.7, 0.6],
  crouch: 0,
  legs: [0.15, 1.2, 1.95, 0.05],
  lean: -0.32,
  yaw: 0,
  pitch: 0.1,
};
const bow: Pose = {
  left: [0.08, 0.1, 0.1, 0.05],
  right: [0.08, 0.1, 0.1, 0.05],
  crouch: 0.04,
  legs: [0.35, 0.9, 0.04, 0.08],
  lean: 0.6,
  yaw: 0,
  pitch: -0.2,
};

export interface FighterPose {
  readonly pose: Pose;
  readonly up: number;
  readonly sways: number;
}

/** While nobody touches him he breathes, and keeps his balance against the wind. */
export function fighterAt(since: number, seconds: number): FighterPose {
  const sways = Math.sin(seconds * 0.9) * 0.03 + Math.sin(seconds * 2.3) * 0.012;
  const b = beats;
  if (since < 0 || since > kickTakes) {
    const breath = Math.sin(seconds * 1.3) * 0.05;
    const { left, right } = crane;
    return {
      pose: {
        ...crane,
        left: [left[0] + breath + sways, left[1], left[2], left[3]],
        right: [right[0] + breath - sways, right[1], right[2], right[3]],
      },
      up: 0,
      sways,
    };
  }
  const leap = (since - b.gathers) / (b.lands - b.gathers);
  const up = leap > 0 && leap < 1 ? 0.62 * 4 * leap * (1 - leap) : 0;
  const steps = [
    [0, b.gathers, crane, gathered],
    [b.gathers, b.kicks, gathered, kick],
    [b.holds, b.lands, kick, gathered],
    [b.lands, b.bows, gathered, bow],
    [b.up, kickTakes, bow, crane],
  ] as const;
  const now = steps.findLast(([from]) => since >= from) ?? steps[0];
  const [from, to, one, other] = now;
  return { pose: mixPoses(one, other, smoothstep(from, to, since)), up, sways: 0 };
}
