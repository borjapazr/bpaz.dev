import { fires } from '@bpaz/map-data';

import type { Point3 } from './camera.ts';

/** Everything that can be heard on the map. */
export const soundIds = [
  'sea',
  'wind',
  'rain',
  'gulls',
  'birds',
  'crickets',
  'fountain',
  'party',
  'club',
  'fire',
  'cowbells',
  'foghorn',
] as const;
export type SoundId = (typeof soundIds)[number];

/** Who listens: where they are and which way their right hand is. */
export interface Listener extends Point3 {
  readonly right: { readonly x: number; readonly z: number };
}

export interface SoundOfNow {
  /** All of them from 0 to 1. */
  readonly night: number;
  readonly rain: number;
  readonly wind: number;
  readonly mist: number;
  readonly festival: string | null;
}

export interface Heard {
  /** From 0, nothing, to 1, right beside it. */
  readonly volume: number;
  /** From -1, on the left, to 1, on the right. */
  readonly side: number;
}

interface Source extends Point3 {
  /** From how far it can be heard, in metres. */
  readonly reach: number;
}

const at = (x: number, y: number, z: number, reach: number): Source => ({ x, y, z, reach });

/** Where each one is born. The sea is heard from the whole coast, and these are some of its beaches. */
const sources: Readonly<Partial<Record<SoundId, readonly Source[]>>> = {
  sea: [
    at(-60, 0, 6, 95),
    at(-48, 0, -30, 80),
    at(-44, 0, 26, 80),
    at(-24, 0, 44, 75),
    at(33, 0, -88, 80),
    at(-14, 0, 60, 70),
  ],
  gulls: [at(-54, 10, 9, 90), at(-11, 6, 46, 70), at(36, 4, -80, 75)],
  birds: [at(50, 6, -8, 60), at(20, 6, 0, 45), at(70, 9, 30, 55), at(28, 10, 60, 50)],
  crickets: [at(54, 5, -2, 55), at(70, 9, 30, 55), at(10, 5, -14, 45)],
  fountain: [at(38.4, 5.4, -2.4, 30)],
  party: [at(80, 7, -26, 85)],
  club: [at(26.1, 6, -20.3, 34)],
};

/** Close is much more than half as far. */
const closeness = (distance: number, reach: number) => Math.max(0, 1 - distance / reach) ** 2;

/** How something is heard that comes from several places at once: the closest one leads. */
function hear(listener: Listener, from: readonly Source[]): Heard {
  let volume = 0;
  let side = 0;
  for (const { x, y, z, reach } of from) {
    const [east, up, south] = [x - listener.x, y - listener.y, z - listener.z];
    const near = closeness(Math.hypot(east, up, south), reach);
    if (near <= volume) continue;
    volume = near;
    const flat = Math.max(4, Math.hypot(east, south));
    side = (east * listener.right.x + south * listener.right.z) / flat;
  }
  return { volume, side: side * 0.7 };
}

/** What is heard once, when it happens, and from how far: in metres. */
const moments = {
  stone: 130,
  breath: 120,
  splash: 70,
  firework: 420,
  tractor: 150,
  takeOff: 160,
  bounce: 45,
  clash: 70,
  roar: 190,
  step: 90,
  shoot: 80,
  kick: 60,
  outboards: 120,
} as const;
export type MomentId = keyof typeof moments;

export const hearOnce = (listener: Listener, moment: MomentId, { x, y, z }: Point3): Heard =>
  hear(listener, [at(x, y, z, moments[moment])]);

const everywhere = (volume: number): Heard => ({ volume: Math.min(1, volume), side: 0 });

/** What is heard from a place, at this hour and with this weather. */
export function listenFrom(listener: Listener, now: SoundOfNow): Readonly<Record<SoundId, Heard>> {
  const { night, rain, wind, mist, festival } = now;
  const day = 1 - night;
  const quiet = 1 - Math.min(1, rain + Math.max(0, wind - 0.4));
  const of = (id: SoundId, amount = 1): Heard => {
    const { volume, side } = hear(listener, sources[id] ?? []);
    return { volume: Math.min(1, volume * amount), side };
  };
  const burning =
    festival === 'san-juan' || festival === 'magosto'
      ? fires[festival].map(([x, y, z, size]) => at(x, y, z, 34 * size))
      : [];
  const sea = of('sea', 0.75 + wind * 0.5);
  return {
    // There is sea on three sides: from high above it is still there, very far away
    sea: { ...sea, volume: Math.max(sea.volume, 0.16) },
    // The higher, the more wind there is
    wind: everywhere(0.05 + wind * 0.75 + Math.min(0.3, listener.y / 420)),
    rain: everywhere(rain),
    gulls: of('gulls', day * quiet * 0.7),
    birds: of('birds', day * quiet * 0.8),
    crickets: of('crickets', night * quiet),
    fountain: of('fountain'),
    party: of('party', night),
    club: of('club', night),
    fire: hear(listener, burning),
    cowbells: hear(listener, festival === 'carnival' ? [at(39.5, 5, 2.7, 30)] : []),
    foghorn: { volume: mist > 0.4 ? 0.35 + sea.volume * 0.65 : 0, side: sea.side },
  };
}
