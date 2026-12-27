import type { Glance } from './greeting.ts';

/** At the door of the stable, with half of her outside. She looks at the road. */
export const milkerPlace = { x: 49.5, y: 4.647, z: -11.02, turn: 0.12, size: 0.98 } as const;
/** Where her eyes are. */
export const milkerEyes = { ahead: 0.7, up: 0.84 } as const;
/** From how near she sees somebody. */
const near = 16;
/** She has a neck, but there is a door on each side of it. */
const most = { yaw: 0.62, pitch: 0.26 } as const;

const clamp = (value: number, limit: number) => Math.min(limit, Math.max(-limit, value));
const soft = (value: number) => {
  const amount = Math.min(1, Math.max(0, value));
  return amount * amount * (3 - 2 * amount);
};

/** Seconds that she chews, and seconds until the next mouthful. */
const chews = 11;
const swallows = 2.4;

/** The jaw: how open, and how much to the side. A cow does not bite, she grinds. */
export function chewingAt(seconds: number): { readonly open: number; readonly aside: number } {
  const time = seconds % (chews + swallows);
  const busy = soft(time / 0.5) * (1 - soft((time - chews + 0.5) / 0.5));
  const beat = seconds * 6.4;
  return { open: (0.055 + 0.055 * Math.sin(beat)) * busy, aside: Math.cos(beat) * 0.085 * busy };
}

/** A fly. Each ear has its own, and it comes when it wants. */
export function flickAt(seconds: number, ear: 0 | 1): number {
  const own = seconds + ear * 2.7;
  const since = own % (ear ? 5.3 : 7.1);
  return since < 0.5 ? Math.sin((since / 0.5) * Math.PI * 3) * (1 - since / 0.5) : 0;
}

/** The tail, from side to side, and now and then as far as her back. */
export const tailAt = (seconds: number): number =>
  Math.sin(seconds * 1.3) * 0.16 +
  Math.max(0, Math.sin(seconds * 0.37)) ** 6 * Math.sin(seconds * 5) * 0.5;

/** Where she wants to look: at who is near, or at whatever goes by. */
export function interestOf(seconds: number, glance: Glance, away: number): Glance {
  if (away > near) return { yaw: Math.sin(seconds * 0.23) * 0.4, pitch: -0.06 };
  return { yaw: clamp(glance.yaw, most.yaw), pitch: clamp(glance.pitch, most.pitch) };
}
