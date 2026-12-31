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
  /** Metres from its middle to its edge, for who is bigger than a boat of the ría. */
  readonly wide?: number;
}
/** Where the others will be, so many seconds from now. */
export type WhoIsIn = (seconds: number) => readonly OnTheWater[];

/** From the middle of a boat to its edge, and the water that it leaves in between. */
const boat = { wide: 1.3, water: 1.6 } as const;
/** Metres between a boat that is there and somebody, without the ones that they always leave. Less than nothing is too near. */
export const waterBetween = ({ x, z }: OnTheWater, other: OnTheWater): number =>
  Math.hypot(other.x - x, other.z - z) - (other.wide ?? boat.wide) - boat.water;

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

/**
 * Three of them, one after another. They come with their fins cutting the water, and each jump takes them a bit
 * farther. The one that jumps highest is not always the first one.
 */
const dolphins = {
  count: 3,
  jumps: 5,
  /** Seconds that they swim before the first one, and after the last. */
  comes: 1.9,
  goes: 1.6,
  every: 2.6,
  inTheAir: 1.2,
  apart: 0.42,
  stride: 4.5,
  leap: 3.1,
  /** Metres from the water to the middle of their body, when only the fin comes out of it. */
  deep: 0.34,
  high: [1.75, 1.35, 1.6],
  /** How long the foam stays where they went out and where they came in. */
  foam: 1,
} as const;

export interface DolphinPose {
  readonly ahead: number;
  readonly aside: number;
  readonly y: number;
  readonly tilt: number;
  /** How much it bends, in radians for each metre of its body: more than zero with its back up. */
  readonly bend: number;
  /** Where its tail is in its beat, from -1 to 1. */
  readonly beat: number;
  readonly isOut: boolean;
  readonly splash: { readonly ahead: number; readonly strength: number };
}

const fade = (seconds: number) =>
  seconds < 0 ? 0 : Math.min(1, seconds / 0.08) * Math.max(0, 1 - seconds / dolphins.foam);

export function dolphinsAt(seconds: number): readonly DolphinPose[] {
  const { comes, every, inTheAir, stride, leap, deep, jumps, high } = dolphins;
  return Array.from({ length: dolphins.count }, (_, index) => {
    const own = seconds - index * dolphins.apart;
    const sinceFirst = own - comes;
    const jump = Math.min(jumps - 1, Math.max(0, Math.floor(sinceFirst / every)));
    const since = sinceFirst - jump * every;
    const start = jump * stride;
    const aside = index * 0.95 + Math.sin(own * 0.7 + index * 2) * 0.12;
    const beat = Math.sin(own * 7.5);
    const isOut = since >= 0 && since < inTheAir;
    // Up from the deep at the beginning, and back to it at the end
    const under =
      -deep -
      1.5 * (1 - smoothstep(0, 1.1, own)) -
      1.6 * smoothstep(inTheAir + 0.5, inTheAir + dolphins.goes, jump === jumps - 1 ? since : 0);
    if (since < 0) {
      const ahead = (since * stride) / every;
      const splash = { ahead: 0, strength: 0 };
      // It looks up before it jumps
      const ready = smoothstep(-0.6, 0, since);
      const tilt = mix(0.05, 0.98, ready);
      const bend = mix(0.06 * beat, 0.12, ready);
      return { ahead, aside, y: under, tilt, bend, beat, isOut, splash };
    }
    const height = high[(index + jump) % high.length] ?? high[0];
    if (isOut) {
      const amount = since / inTheAir;
      const arc = Math.sin(amount * Math.PI);
      return {
        ahead: start + amount * leap,
        aside,
        y: -deep + arc * (height + deep),
        tilt: 0.98 * Math.cos(amount * Math.PI),
        bend: 0.12 + 0.42 * arc,
        beat: Math.sin(amount * 9) * (1 - amount) * 0.8,
        isOut,
        splash: { ahead: start + 0.35, strength: fade(since) * 0.7 },
      };
    }
    // Head first, as deep as it has jumped high, and up again for the next one
    const amount = Math.min(1, (since - inTheAir) / (every - inTheAir));
    const dive = Math.sin(amount * Math.PI) * 0.75;
    // For the next jump it looks up. After the last one it goes on down
    const looks = jump === jumps - 1 ? -0.35 : 0.98;
    return {
      ahead: start + leap + amount * (stride - leap),
      aside,
      y: under - dive,
      tilt: mix(-0.98, looks, smoothstep(0, 1, amount)),
      // To come up again it bends the other way
      bend: 0.12 - 0.36 * Math.sin(amount * Math.PI),
      beat,
      isOut,
      splash: { ahead: start + leap - 0.35, strength: fade(since - inTheAir) },
    };
  });
}

const octopus = { stays: 25, deep: -12 } as const;

/** The sea boils first, then it comes up, stays for a while and goes back down. */
export function octopusAt(seconds: number): { readonly y: number; readonly foam: number } | null {
  if (seconds < 0 || seconds > octopus.stays) return null;
  const up = howFarUp('octopus', seconds);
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

/** Seconds between which each one of the slow ones comes out of the water, and goes under it. */
const tides = {
  octopus: { up: [1.6, 5.4], down: [19, 23] },
  nautilus: { up: [0.5, 5], down: [nautilusTakes - 8, nautilusTakes - 2] },
} as const;
const howFarUp = (who: keyof typeof tides, seconds: number) => {
  const { up, down } = tides[who];
  return smoothstep(up[0], up[1], seconds) * (1 - smoothstep(down[0], down[1], seconds));
};

export interface NautilusPose extends OnTheWater {
  readonly y: number;
  readonly turn: number;
  readonly tilt: number;
  /** Enough of it out of the water to leave a wake. */
  readonly isUp: boolean;
}

/** `skips` are the seconds of its visit that it has given up to go under before: it goes on from where it was. */
export function nautilusAt(seconds: number, skips = 0): NautilusPose | null {
  const moment = seconds + skips;
  if (seconds < 0 || moment > needs.nautilus.lasts) return null;
  const up = howFarUp('nautilus', moment);
  const { x, z, turn } = nautilusWay.at(seconds * nautilusSpeed);
  return {
    x,
    z,
    turn,
    y: mix(-2.6, 0.05, up),
    tilt: (1 - up) * (moment < 8 ? 0.14 : -0.14),
    isUp: up > 0.8,
  };
}

/** Where they come up. No article will ever be here: the twelve buoys have their own water. */
export const appearances: readonly Appearance[] = [
  { who: 'whale', x: -108, z: 12, heading: -0.152 },
  { who: 'whale', x: -88, z: 6, heading: -0.9 },
  { who: 'whale', x: -92, z: -72, heading: 0.09 },
  { who: 'whale', x: -128, z: 56, heading: -0.12 },
  // Three waters with nothing in them, west of the rock of the lighthouse
  { who: 'dolphins', x: -72, z: 24, heading: 1.9 },
  { who: 'dolphins', x: -100, z: 8, heading: 0.1 },
  { who: 'dolphins', x: -96, z: 30, heading: 0.45 },
  { who: 'octopus', x: -72, z: 17, heading: -0.45 },
  { who: 'octopus', x: -59, z: 57, heading: -0.45 },
  { who: 'nautilus', x: -43, z: 22.5, heading: 0 },
];

/** Where each one comes up when it is called: the place that is seen best from the coast. */
export const whenCalled: Readonly<Record<CreatureId, Appearance>> = {
  whale: { who: 'whale', x: -88, z: 6, heading: -0.9 },
  dolphins: { who: 'dolphins', x: -72, z: 24, heading: 1.9 },
  octopus: { who: 'octopus', x: -72, z: 17, heading: -0.45 },
  nautilus: { who: 'nautilus', x: -43, z: 22.5, heading: 0 },
};

/** How much water each one takes, in metres round it, and for how many seconds. */
export const needs: Readonly<
  Record<CreatureId, { readonly reach: number; readonly lasts: number }>
> = {
  whale: { reach: 6, lasts: whale.breath * whale.breaths },
  dolphins: {
    reach: 3,
    lasts: dolphins.comes + dolphins.jumps * dolphins.every + dolphins.goes,
  },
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
    who === 'whale'
      ? seconds * whale.speed
      : ((seconds - dolphins.comes) / dolphins.every) * dolphins.stride;
  return { x: x + Math.cos(heading) * ahead, z: z - Math.sin(heading) * ahead };
}

/** How much of the sea their bodies take, from the middle, without the foam. */
export const bodies: Readonly<Record<CreatureId, number>> = {
  whale: 3.4,
  dolphins: 2.4,
  octopus: 4.6,
  nautilus: 3.6,
};

/**
 * Somebody has pressed a boat, and it does not wait: who is going to be under it goes down before, from as high as it is.
 * What it says are the seconds of its visit that it gives up. The whale and the dolphins are never in the way.
 */
export function yieldsTo(boatIn: WhoIsIn, one: Appearance, since: number, skipped = 0): number {
  const { who } = one;
  if (who !== 'octopus' && who !== 'nautilus') return 0;
  const left = needs[who].lasts - since - skipped;
  const isInTheWay = Array.from({ length: Math.ceil(left * 5) }, (_, look) => look / 5).some(
    (seconds) => {
      const water = { ...waterOf(one, since + seconds), wide: bodies[who] };
      return boatIn(seconds).some((boatThen) => waterBetween(boatThen, water) < 0);
    },
  );
  if (!isInTheWay) return 0;
  const { up, down } = tides[who];
  const moment = since + skipped;
  const risen = Math.min(1, Math.max(0, (moment - up[0]) / (up[1] - up[0])));
  return Math.max(0, down[0] + (1 - risen) * (down[1] - down[0]) - moment);
}

/** Nobody crosses a boat: there have to be so many metres of water between them. */
const courtesy = 5;

/**
 * At sea there are turns. Before coming up, each one looks at where the boats are going to be while
 * it is there, and if one of them is going to pass too close, it waits.
 */
export function isFree(appearance: Appearance, boatsIn: WhoIsIn): boolean {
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
