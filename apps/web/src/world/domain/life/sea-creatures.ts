import type { SecretId } from '@bpaz/contracts';

import { smoothstep } from '../entrance/timeline.ts';
import { createRoute } from './route.ts';

/** Who lives under the water, and comes up now and then. */
export type CreatureId = Extract<SecretId, 'whale' | 'dolphins' | 'octopus' | 'nautilus'>;

/** Somebody who comes up at a place. The heading is the turn of the model: 0 looks to the east. */
export interface Appearance {
  readonly who: CreatureId;
  readonly x: number;
  readonly z: number;
  readonly heading: number;
}

export interface OnTheWater {
  readonly x: number;
  readonly z: number;
}

const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;

/** Three times it comes up to breathe, and the fourth it says goodbye with its tail. */
const whale = { breath: 5.5, breaths: 4, speed: 1.5 } as const;

export interface WhalePose {
  /** How far it has gone since it came up. */
  readonly ahead: number;
  readonly y: number;
  readonly tilt: number;
  readonly fluke: number;
  /** From 0 to 1. */
  readonly blow: number;
  readonly foam: number;
}

export function whaleAt(seconds: number): WhalePose | null {
  const breath = Math.floor(seconds / whale.breath);
  if (seconds < 0 || breath >= whale.breaths) return null;
  const amount = (seconds % whale.breath) / whale.breath;
  const isGoodbye = breath === whale.breaths - 1;
  const up = Math.sin(amount * Math.PI);
  return {
    ahead: seconds * whale.speed,
    y: mix(-2.6, -0.1, up),
    tilt: isGoodbye ? -1.15 * smoothstep(0.1, 0.6, amount) : mix(0.3, -0.34, amount),
    // It opens like a fan for who stays behind, and does not lie flat on the horizon
    fluke: isGoodbye ? mix(0.6, -0.1, smoothstep(0.2, 0.6, amount)) : Math.sin(amount * 6) * 0.3,
    blow: isGoodbye ? 0 : smoothstep(0.3, 0.4, amount) * (1 - smoothstep(0.48, 0.72, amount)),
    foam: up * 0.8,
  };
}

/** Three of them, one after another, and each jump takes them a bit farther. */
const dolphins = {
  count: 3,
  jumps: 5,
  every: 2.5,
  inTheAir: 1.35,
  apart: 0.45,
  stride: 4.4,
  leap: 3.4,
  /** How long the foam stays where they went out and where they came in. */
  foam: 0.9,
} as const;

export interface DolphinPose {
  readonly aside: number;
  /** Null under the water. */
  readonly jump: { readonly ahead: number; readonly y: number; readonly tilt: number } | null;
  readonly splash: { readonly ahead: number; readonly strength: number };
}

const fade = (seconds: number) =>
  seconds < 0 ? 0 : Math.min(1, seconds / 0.08) * Math.max(0, 1 - seconds / dolphins.foam);

export function dolphinsAt(seconds: number): readonly DolphinPose[] {
  return Array.from({ length: dolphins.count }, (_, index) => {
    const own = seconds - index * dolphins.apart;
    const jump = Math.min(dolphins.jumps - 1, Math.max(0, Math.floor(own / dolphins.every)));
    const start = jump * dolphins.stride;
    const since = own - jump * dolphins.every;
    const amount = since / dolphins.inTheAir;
    const goesIn = fade(since - dolphins.inTheAir);
    return {
      aside: index * 0.8,
      jump:
        amount < 0 || amount > 1
          ? null
          : {
              ahead: start + amount * dolphins.leap,
              y: -0.5 + Math.sin(amount * Math.PI) * 2.1,
              tilt: mix(1.05, -1.05, amount),
            },
      splash:
        goesIn > 0
          ? { ahead: start + dolphins.leap - 0.3, strength: goesIn }
          : { ahead: start + 0.3, strength: fade(since) * 0.7 },
    };
  });
}

const octopus = { stays: 25, deep: -12 } as const;

/** The sea boils first, then it comes up, stays for a while and goes back down. */
export function octopusAt(seconds: number): { readonly y: number; readonly foam: number } | null {
  if (seconds < 0 || seconds > octopus.stays) return null;
  const up = smoothstep(1.6, 5.4, seconds) * (1 - smoothstep(19, 23, seconds));
  return {
    y: mix(octopus.deep, -0.7, up),
    foam: smoothstep(0.2, 2, seconds) * (1 - smoothstep(22, 25, seconds)),
  };
}

/**
 * With the gold of Rande on board, from the mouth of the ría to the open sea, as Verne told it. It
 * keeps to the north of the way of the boats: on theirs it hardly ever found room. In centimetres.
 */
// prettier-ignore
const nautilusWay = createRoute([
  -4300, 0, 2250, -4700, 0, 2100, -5200, 0, 2050, -5800, 0, 2050, -6500, 0, 2100, -7300, 0, 2200,
  -8200, 0, 2350, -9000, 0, 2500,
], false);
const nautilusSpeed = 1.6;
const nautilusTakes = nautilusWay.length / nautilusSpeed;

export interface NautilusPose extends OnTheWater {
  readonly y: number;
  readonly turn: number;
  readonly tilt: number;
  /** Enough of it out of the water to leave a wake. */
  readonly isUp: boolean;
}

export function nautilusAt(seconds: number): NautilusPose | null {
  if (seconds < 0 || seconds > nautilusTakes) return null;
  const up =
    smoothstep(0.5, 5, seconds) * (1 - smoothstep(nautilusTakes - 8, nautilusTakes - 2, seconds));
  const { x, z, turn } = nautilusWay.at(seconds * nautilusSpeed);
  return {
    x,
    z,
    turn,
    y: mix(-2.6, 0.05, up),
    tilt: (1 - up) * (seconds < 8 ? 0.14 : -0.14),
    isUp: up > 0.8,
  };
}

/** Where they come up. No article will ever be here: the twelve buoys have their own water. */
export const appearances: readonly Appearance[] = [
  { who: 'whale', x: -108, z: 12, heading: -0.152 },
  { who: 'whale', x: -88, z: 6, heading: -0.9 },
  { who: 'whale', x: -92, z: -72, heading: 0.09 },
  { who: 'whale', x: -86, z: 66, heading: -0.2 },
  { who: 'dolphins', x: -84, z: 14, heading: -1 },
  { who: 'dolphins', x: -60, z: 6, heading: -1.3 },
  { who: 'dolphins', x: -48, z: 44, heading: -1.571 },
  { who: 'octopus', x: -72, z: 17, heading: -0.45 },
  { who: 'octopus', x: -57, z: 64, heading: -0.45 },
  { who: 'nautilus', x: -43, z: 22.5, heading: 0 },
];

/** Where each one comes up when it is called: the place that is seen best from the coast. */
export const whenCalled: Readonly<Record<CreatureId, Appearance>> = {
  whale: { who: 'whale', x: -88, z: 6, heading: -0.9 },
  dolphins: { who: 'dolphins', x: -60, z: 6, heading: -1.3 },
  octopus: { who: 'octopus', x: -72, z: 17, heading: -0.45 },
  nautilus: { who: 'nautilus', x: -43, z: 22.5, heading: 0 },
};

/** How much water each one takes, in metres round it, and for how many seconds. */
export const needs: Readonly<
  Record<CreatureId, { readonly reach: number; readonly lasts: number }>
> = {
  whale: { reach: 6, lasts: whale.breath * whale.breaths },
  dolphins: { reach: 3, lasts: dolphins.jumps * dolphins.every + 1 },
  octopus: { reach: 8.5, lasts: octopus.stays },
  nautilus: { reach: 5, lasts: nautilusTakes },
};

/** Where its water is, so many seconds after it comes up. */
export function waterOf({ who, x, z, heading }: Appearance, seconds: number): OnTheWater {
  if (who === 'octopus') return { x, z };
  if (who === 'nautilus') {
    return nautilusWay.at(Math.min(nautilusWay.length, seconds * nautilusSpeed));
  }
  const ahead =
    who === 'whale' ? seconds * whale.speed : (seconds / dolphins.every) * dolphins.stride;
  return { x: x + Math.cos(heading) * ahead, z: z - Math.sin(heading) * ahead };
}

/** Nobody crosses a boat: there have to be so many metres of water between them. */
const courtesy = 5;

/**
 * At sea there are turns. Before coming up, each one looks at where the boats are going to be while
 * it is there, and if one of them is going to pass too close, it waits.
 */
export function isFree(
  appearance: Appearance,
  boatsIn: (seconds: number) => readonly OnTheWater[],
): boolean {
  const { reach, lasts } = needs[appearance.who];
  for (let seconds = 0; seconds <= lasts; seconds += 0.5) {
    const water = waterOf(appearance, seconds);
    const isClose = ({ x, z }: OnTheWater) =>
      Math.hypot(x - water.x, z - water.z) < reach + courtesy;
    if (boatsIn(seconds).some(isClose)) return false;
  }
  return true;
}

/**
 * Who comes next: somebody with free water, better where the visitor is looking, and not the last
 * one again if there is anybody else.
 */
export function nextToCome(
  free: readonly Appearance[],
  isSeen: (water: OnTheWater) => boolean,
  last: CreatureId | null,
  chance: number,
): Appearance | null {
  const seen = free.filter((one) => isSeen(waterOf(one, needs[one.who].lasts / 2)));
  const others = (seen.length > 0 ? seen : free).filter(({ who }) => who !== last);
  const candidates = others.length > 0 ? others : seen;
  // The one with more places is not the one that comes more often
  const kinds = [...new Set(candidates.map(({ who }) => who))];
  const kind = kinds[Math.floor(chance * kinds.length)];
  const own = candidates.filter(({ who }) => who === kind);
  return own[Math.floor(((chance * kinds.length) % 1) * own.length)] ?? null;
}
