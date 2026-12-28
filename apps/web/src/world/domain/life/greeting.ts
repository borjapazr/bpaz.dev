/** Somebody who stands somewhere, and which way they look. Angles in radians. */
export interface Standing {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly turn: number;
}

export interface Glance {
  /** How much the head turns to the side, and how much it goes up. */
  readonly yaw: number;
  readonly pitch: number;
}

const farthest = 60;
/** Beyond this a neck does not turn. */
const mostYaw = 1.15;
const mostPitch = 0.42;
const clamp = (value: number, most: number) => Math.min(most, Math.max(-most, value));

/** How to look at somebody. When they are too far, or behind, one looks ahead. */
export function glanceAt(
  eye: { readonly x: number; readonly y: number; readonly z: number },
  { x, y, z, turn }: Standing,
): Glance {
  const [east, up, south] = [eye.x - x, eye.y - y, eye.z - z];
  const flat = Math.hypot(east, south);
  const aside = Math.atan2(east, south) - turn;
  const yaw = Math.atan2(Math.sin(aside), Math.cos(aside));
  if (Math.hypot(flat, up) > farthest || Math.abs(yaw) > 2.2) return { yaw: 0, pitch: 0 };
  return { yaw: clamp(yaw, mostYaw), pitch: clamp(Math.atan2(up, flat), mostPitch) };
}

const soft = (value: number, from: number, to: number) => {
  const amount = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return amount * amount * (3 - 2 * amount);
};

const afterArriving = 0.5;
const greetingLasts = 3.4;
const between = 13;

/**
 * How high the hand is, from 0 to 1, since somebody came near. It goes up a moment after they arrive,
 * waves and comes down. If they stay, it happens again now and then.
 */
export function handUp(secondsNear: number): number {
  const since = secondsNear - afterArriving;
  // Nobody has come yet, and nobody ever: from infinity comes an arm that is nowhere
  if (since < 0 || !Number.isFinite(since)) return 0;
  const seconds = since % between;
  return soft(seconds, 0, 0.55) * (1 - soft(seconds, greetingLasts - 0.7, greetingLasts));
}
