import type { Point3 } from '../camera.ts';
import type { Pose, Stance } from './pose.ts';

/** In the square, where the paving goes down a bit and the rain stays. */
export const puddle = { x: 37.95, y: 4.612, z: 1.75, wide: 0.5 } as const;
/** Seconds from one jump to the next one, and how much of them is in the air. */
const every = 1.7;
const [leaves, lands] = [0.62, 1.12] as const;
const high = 0.34;

const ready: Pose = {
  left: [0.3, -0.7, 0.4, 0],
  right: [0.3, -0.7, 0.4, 0],
  crouch: 0.62,
  lean: 0.34,
  yaw: 0,
  pitch: -0.3,
};
const flying: Pose = {
  left: [1.1, 1.5, 0.3, 0],
  right: [1.1, 1.5, 0.3, 0],
  crouch: 0,
  legs: [0.75, 1.25, 0.75, 1.25],
  lean: 0.05,
  yaw: 0,
  pitch: 0.2,
};
const happy: Pose = {
  left: [0.8, 0.5, 0.7, 0],
  right: [0.8, 0.5, 0.7, 0],
  crouch: 0.3,
  lean: 0.12,
  yaw: 0,
  pitch: 0.25,
};

const soft = (value: number) => {
  const amount = Math.min(1, Math.max(0, value));
  return amount * amount * (3 - 2 * amount);
};

/** How he is at a moment, with the two poses that he goes from and to. */
export interface Jump {
  readonly stance: Omit<Stance, 'pose'>;
  readonly from: Pose;
  readonly to: Pose;
  readonly amount: number;
}

/** Both feet together, once and again. Each time he looks a bit more to one side. */
export function jumperAt(seconds: number): Jump {
  const time = seconds % every;
  const part = (time - leaves) / (lands - leaves);
  const isUp = part > 0 && part < 1;
  const turns = Math.floor(seconds / every) + (isUp ? soft(part) : part >= 1 ? 1 : 0);
  const [from, to, amount] =
    time < leaves
      ? [happy, ready, soft(time / 0.45)]
      : time < lands
        ? [ready, flying, soft((time - leaves) / 0.16) * (1 - soft((time - lands + 0.14) / 0.14))]
        : [ready, happy, soft((time - lands) / 0.4)];
  return {
    stance: {
      x: puddle.x,
      y: puddle.y,
      z: puddle.z,
      up: isUp ? high * 4 * part * (1 - part) : 0,
      turn: -0.5 + Math.sin(turns * 1.9) * 0.9,
      stride: 0,
      effort: 0,
    },
    from,
    to,
    amount,
  } as const;
}

/** Seconds since he fell on it, or null when the water has already come down. */
export function splashAge(seconds: number): number | null {
  const since = ((seconds % every) - lands + every) % every;
  return since < 0.62 ? since : null;
}

export const drops = 22;
/** A drop of a splash, from the middle of the puddle. */
export function dropAt(index: number, age: number): Point3 & { readonly size: number } {
  const own = Math.sin(index * 12.9898) * 43758.5453;
  const loose = own - Math.floor(own);
  const way = (index / drops) * Math.PI * 2 + loose;
  const [out, up] = [0.75 + loose * 0.7, 1.7 + (1 - loose) * 1.1];
  const y = up * age - 4.9 * age ** 2;
  return {
    x: Math.sin(way) * (0.16 + out * age),
    y: Math.max(0, y),
    z: Math.cos(way) * (0.16 + out * age),
    size: y > 0 ? 1 - age * 0.9 : 0,
  };
}
