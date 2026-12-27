import { fires } from '@bpaz/map-data';

import type { Point3 } from './camera.ts';
import { joint } from './life/welder.ts';

/** Everything that can be heard on the map. The ones of each place come after the ones of the weather. */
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
  'welding',
  'cows',
  'harbour',
  'shipyard',
  'traffic',
  'people',
  'furancho',
  'bagpipe',
  'stadium',
  'mill',
  'antenna',
  'salon',
  'workshop',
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
  /** How strong the arc of who welds is at this moment. */
  readonly arc: number;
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
  fountain: [at(38.4, 5.4, -2.4, 26)],
  party: [at(80, 7, -26, 85)],
  club: [at(26.1, 6, -20.3, 34)],
  welding: [at(joint.x, joint.y, joint.z, 36)],
  cows: [at(50, 5.5, -11.4, 34), at(64, 5.2, -1.6, 46), at(-6, 5, 5, 30)],
  // Water against the stone, ropes, and the tackle of the sailing boats. Also where the boat of the Sil ties up
  harbour: [
    at(-39.5, 0.8, 11.5, 40),
    at(38, 1, -69, 46),
    at(-30, 0.5, 40, 34),
    at(66, 5.2, 35.7, 28),
  ],
  shipyard: [at(-24, 3, 51, 44)],
  traffic: [
    at(18, 5, -24, 34),
    at(-7, 3.5, 57, 38),
    at(33, 3.5, -57, 34),
    at(17.5, 4.5, 4.8, 30),
    at(1, 7, 33, 40),
    at(-26, 5, -13, 34),
  ],
  // The Obradoiro, the square of Ordes, María Pita, and the centre of Vigo
  people: [at(8, 6.4, 16, 32), at(15.5, 5.6, -20, 26), at(37, 4, -61, 24), at(-14, 3, 57, 28)],
  furancho: [at(-9.4, 2.6, 29.4, 28)],
  bagpipe: [at(4.6, 6.6, 15.2, 34)],
  stadium: [at(24.9, 3, -60.5, 34)],
  mill: [at(52.2, 4.6, 9.3, 16)],
  antenna: [at(77, 16, 42.6, 40)],
  salon: [at(38.8, 5.6, -24.8, 30)],
  workshop: [at(23.5, 5, -8.6, 20)],
};

/**
 * Where the ear is: between the eye and what is looked at. A phone looks at the same thing from farther,
 * and it has to be heard as much.
 */
export function earOf(eye: Point3, looked: Point3): Point3 {
  const nearer = 0.7;
  return {
    x: eye.x + (looked.x - eye.x) * nearer,
    y: eye.y + (looked.y - eye.y) * nearer,
    z: eye.z + (looked.z - eye.z) * nearer,
  };
}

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
  const { night, rain, wind, mist, festival, arc } = now;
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
    // Under his roof he does not mind if it rains
    welding: of('welding', arc),
    cows: of('cows', 0.35 + day * 0.65),
    harbour: of('harbour', 0.7 + wind * 0.5),
    shipyard: of('shipyard', day),
    traffic: of('traffic', 0.35 + day * 0.65),
    people: of('people', day * (1 - rain)),
    furancho: of('furancho', 0.55 + day * 0.45),
    bagpipe: of('bagpipe', day * (1 - Math.min(1, rain * 2))),
    stadium: of('stadium', rain < 0.8 ? 0.4 + day * 0.6 : 0),
    mill: of('mill'),
    antenna: of('antenna', 0.6 + night * 0.4),
    salon: of('salon', day),
    workshop: of('workshop'),
  };
}
