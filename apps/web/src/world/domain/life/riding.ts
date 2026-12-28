import { reach, riderSize } from './cycling.ts';
import { type Arm, body, type Pose } from './pose.ts';

interface Spot {
  /** Ahead, and up from the ground, in metres of the machine. */
  readonly x: number;
  readonly y: number;
}

/** Where somebody touches a machine with two wheels. */
export interface Seat {
  readonly hips: Spot;
  readonly hands: Spot & { readonly aside: number };
  readonly feet: Spot;
  readonly leans: number;
}

/** The two that fit on the motorbike of `art/pieces/partner.py`. */
export const inFront: Seat = {
  hips: { x: -0.2, y: 0.74 },
  hands: { x: 0.27, y: 0.92, aside: 0.32 },
  feet: { x: 0.05, y: 0.25 },
  leans: 0.16,
};
export const behind: Seat = {
  hips: { x: -0.56, y: 0.78 },
  hands: { x: -0.1, y: 0.98, aside: 0.05 },
  feet: { x: -0.27, y: 0.33 },
  leans: 0.2,
};

/** From metres of the machine to the ones of who is on it. */
const own = (metres: number) => metres / riderSize;

/** Sitting there, with the hands and the feet where they have to be. */
export function seated({ hips, hands, feet, leans }: Seat): Pose {
  const high = body.shoulder.up - body.hip;
  const [ahead, down] = [
    own(hands.x - hips.x) - Math.sin(leans) * high,
    Math.cos(leans) * high - own(hands.y - hips.y),
  ];
  const aside = own(hands.aside) - body.shoulder.aside;
  const arms = reach(Math.hypot(ahead, aside), down, body.upperArm, body.foreArm);
  const arm: Arm = [
    Math.atan2(aside, Math.hypot(ahead, down)),
    arms.whole - arms.opens + leans,
    arms.bends,
    aside < 0 ? 0.5 : 0,
  ];
  const leg = reach(own(feet.x - hips.x), own(hips.y - feet.y), body.hip - body.knee, body.knee);
  const [hip, knee] = [leg.whole + leg.opens, leg.bends];
  return {
    left: arm,
    right: arm,
    crouch: 0,
    legs: [hip, knee, hip, knee],
    lean: leans,
    yaw: 0,
    pitch: leans * 0.6,
  };
}
