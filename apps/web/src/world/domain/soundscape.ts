import { fires } from '@bpaz/map-data';

import type { Point3 } from './camera.ts';
import { meadow } from './life/game.ts';
import { joint } from './life/shed.ts';
import { stadiums } from './life/stadiums.ts';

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
  'christmas',
] as const;
export type SoundId = (typeof soundIds)[number];

/**
 * How loud each recording is by itself, in LUFS, which is how an ear measures. They are asked for and made like this:
 * `tools/sound/orders.ts`.
 */
export const howLoud: Readonly<Record<SoundId, number>> = {
  sea: -23.5,
  wind: -26,
  rain: -24,
  gulls: -27,
  birds: -28,
  crickets: -30,
  fountain: -25,
  party: -19.5,
  club: -18,
  fire: -25,
  cowbells: -24,
  foghorn: -23.5,
  welding: -22,
  cows: -27,
  harbour: -26,
  shipyard: -25,
  traffic: -25.5,
  people: -26,
  furancho: -26,
  bagpipe: -24,
  stadium: -23,
  mill: -25,
  antenna: -27,
  salon: -31,
  workshop: -26.5,
  christmas: -24,
};

/**
 * How long the end of a place and its next beginning sound at the same time, in seconds. What has a beat is cut for the
 * beat to go on: `tools/sound/orders.ts`.
 */
export const overlap = 1.4;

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
  /** The band is on the stage. */
  readonly band: boolean;
  /** How strong the arc of who welds is at this moment. */
  readonly arc: number;
  /** The brothers have their swords out. */
  readonly duel: boolean;
  /** How loud the people of the nearest stadium are, from 0 to 1. */
  readonly cheers: number;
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
    at(-56, 0, 4, 78),
    at(-48, 0, -30, 52),
    at(-44, 0, 26, 50),
    at(-38, 0, 50, 46),
    at(48, 0, -94, 46),
    at(24, 0, -76, 40),
    at(-14, 0, 66, 40),
  ],
  gulls: [at(-54, 10, 9, 54), at(-36, 5, 48, 42), at(46, 10, -84, 46)],
  birds: [at(50, 6, -8, 60), at(20, 6, 0, 45), at(70, 9, 30, 55), at(28, 10, 60, 50)],
  crickets: [at(54, 5, -2, 55), at(70, 9, 30, 55), at(10, 5, -14, 45)],
  fountain: [at(38.4, 5.4, -2.4, 20)],
  party: [at(80, 7, -26, 85)],
  club: [at(26.1, 6, -20.3, 34)],
  // It is loud, and even so it is only of whoever comes to see him: from the next street there is none
  welding: [at(joint.x, joint.y, joint.z, 21)],
  cows: [at(50, 5.5, -11.4, 34), at(64, 5.2, -1.6, 46), at(-6, 5, 5, 30)],
  // Water against the stone, ropes, and the tackle of the sailing boats. Also where the boat of the Sil ties up
  harbour: [
    at(-39.5, 0.8, 11.5, 25),
    at(46, 1, -67, 40),
    at(-30, 0.5, 40, 24),
    at(66, 5.2, 35.7, 28),
  ],
  shipyard: [at(-24, 3, 51, 29)],
  traffic: [
    at(18, 5, -24, 30),
    at(-7, 3.5, 57, 32),
    at(35, 3.5, -57, 24),
    at(17.5, 4.5, 4.8, 26),
    at(1, 7, 33, 34),
    at(-26, 5, -13, 34),
  ],
  // The Obradoiro, the square of Ordes, María Pita, the centre of Vigo, its campus and the door of Plexus
  people: [
    at(8, 6.4, 16, 32),
    at(15.5, 5.6, -20, 28),
    at(37, 4, -61, 24),
    at(-14, 3, 57, 28),
    at(9.5, 9, 69, 38),
    at(27, 4.6, 10, 22),
  ],
  furancho: [at(-9.4, 2.6, 29.4, 28)],
  bagpipe: [at(4.6, 6.6, 15.2, 34)],
  stadium: stadiums.map(({ at: { x, y, z }, size }) => at(x, y + 1, z, 11 + size * 12)),
  mill: [at(52.2, 4.6, 9.3, 16)],
  antenna: [at(77, 16, 42.6, 40)],
  salon: [at(38.8, 5.6, -24.8, 30)],
  workshop: [at(23.5, 5, -8.6, 20)],
  christmas: [at(-11.5, 5, 52, 64)],
};

/** Those who pick grapes talk from one row to another. */
const harvesters = [at(66, 8, 30.5, 34)];

/**
 * Where the ear is: between the eye and what is looked at. A phone looks at the same thing from almost
 * twice as far, and it has to be heard as much.
 */
export function earOf(eye: Point3, looked: Point3, isTall = false): Point3 {
  const nearer = isTall ? 0.84 : 0.7;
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
  takeOff: 160,
  ball: 20,
  clash: 70,
  roar: 190,
  step: 90,
  shoot: 80,
  kick: 60,
  // The ones of the football are of its stadium: from the next place there is no match
  whistle: 22,
  goal: 24,
  miss: 23,
  outboards: 120,
  dryer: 30,
  saucer: 90,
  beam: 90,
  rumble: 130,
  // A packet that arrives at the end of a row of the hórreo
  bip: 26,
  sails: 110,
  // It falls outside of the map, and all of it hears it
  thunder: 1300,
  // Of nowhere on the map: it is only of who has found something
  found: 1,
} as const;
export type MomentId = keyof typeof moments;

/** Music of the scenes of the map. It is of nowhere on it: it goes with who watches. */
export const scoreIds = [
  // The camera follows these ones
  'ride',
  'road',
  'galleon',
  'eightyeight',
  // And these ones go on in front of whoever has pressed something
  'chase',
  'duel',
  'awakening',
  'march',
  'balance',
  'race',
  'deep',
  'organ',
  'kraken',
  'pod',
  'visitors',
  'moonlight',
  'procession',
] as const;
export type ScoreId = (typeof scoreIds)[number];
/** Which one, and how many seconds of it have gone. */
export interface Score {
  readonly id: ScoreId;
  readonly since: number;
}

/** The duel, as if it were one more place. LP45 is fifteen metres away, and by night both of them sound. */
const duelPlace = at(meadow.x, meadow.y + 0.7, meadow.z, 34);

/**
 * How much is left of the swords, and of everything else, for who is so near each of them. On the way from
 * one to the other the first one goes before the second one comes: there is no point with both.
 */
function shareOut(duel: number, rest: number): { readonly swords: number; readonly rest: number } {
  if (duel === 0) return { swords: 0, rest: 1 };
  const nearer = duel / Math.max(rest, 0.001);
  return { swords: soft((nearer - 0.95) / 0.25), rest: 1 - soft((nearer - 0.7) / 0.25) };
}

/**
 * What gets through the wall of a place that is closed, in hertz, for whoever hears it with this volume. From the street
 * there is only its bass, and at the door all of it.
 */
export function throughTheDoor(volume: number): number {
  const [closed, open] = [420, 16_000];
  return closed * (open / closed) ** soft(volume / 0.62);
}

export function hearOnce(listener: Listener, moment: MomentId, { x, y, z }: Point3): Heard {
  const heard = hear(listener, [at(x, y, z, moments[moment])]);
  if (moment !== 'clash') return heard;
  // For who is at the door of LP45, the swords are behind the music
  const club = hear(listener, sources.club ?? []).volume;
  const { swords } = shareOut(hear(listener, [duelPlace]).volume, club);
  return { ...heard, volume: heard.volume * swords };
}

const everywhere = (volume: number): Heard => ({ volume: Math.min(1, volume), side: 0 });

/** What is between one thing and another. The rest says where one is. */
const air: ReadonlySet<SoundId> = new Set(['sea', 'wind', 'gulls', 'birds', 'crickets']);
/** These two are for warning, and nobody lowers them. */
const warnings: ReadonlySet<SoundId> = new Set(['rain', 'foghorn']);
const isVoice = (id: SoundId) => !air.has(id) && !warnings.has(id);
/** As many as can be told from each other. */
const voicesAtOnce = 2;

type Heards = Readonly<Record<SoundId, Heard>>;

const soft = (value: number) => {
  const amount = Math.min(1, Math.max(0, value));
  return amount * amount * (3 - 2 * amount);
};

/**
 * Everything at once is noise. What is nearest leads, one more goes with it if it is nearly as near, and
 * the air goes down to let them be heard. Where nothing happens, the air is all that there is.
 *
 * `could` is how loud each one would be if it did not stop: who welds stops to look, and the cows do not
 * come and go with his arc.
 *
 * `duel` is how near the swords are. They only sound when they meet, so what is under them has to go quiet by
 * itself: music that comes and goes with each blow is worse than both at once.
 */
export function mix(heard: Heards, could: Heards = heard, duel = 0): Heards {
  const voices = soundIds
    .filter((id) => isVoice(id) && could[id].volume > 0)
    .toSorted((one, other) => could[other].volume - could[one].volume);
  const lead = voices[0] ? could[voices[0]].volume : 0;
  const underSwords = shareOut(duel, lead).rest;
  const shareOf = (id: SoundId): number => {
    if (warnings.has(id)) return 1;
    if (!isVoice(id)) return 1 - 0.74 * soft((lead * underSwords) / 0.55);
    const place = voices.indexOf(id);
    // Where nobody is near there is no leader either, and nothing to compare with
    if (place === -1 || place >= voicesAtOnce) return 0;
    return soft((could[id].volume / lead - 0.36) / 0.4) * underSwords;
  };
  const mixed: Record<SoundId, Heard> = { ...heard };
  for (const id of soundIds) {
    mixed[id] = { ...heard[id], volume: heard[id].volume * shareOf(id) };
  }
  return mixed;
}

/** How loud the map is wherever one is, in LUFS: under somebody who talks, and over the silence of a room. */
const normal = -28.5;
/** An ear gets used to a place, and not all the way: a street is still louder than a hill. */
const getsUsed = 0.85;
/** As much as it can do, in decibels. A place with nothing in it goes on being quiet. */
const turned = { down: -8, up: 11 } as const;

/**
 * How much all of it has to be turned up or down for a place to be heard as any other. From the disco to the harbour of A
 * Coruña at night there were twenty decibels: whoever turned it up for one jumped from the chair with the other. It turns
 * everything alike, so what is heard, and from how far, does not change.
 */
export function normalTone(heard: Heards): number {
  const power = soundIds.reduce(
    (sum, id) => sum + heard[id].volume ** 2 * 10 ** (howLoud[id] / 10),
    0,
  );
  if (power === 0) return 1;
  const missing = (normal - 10 * Math.log10(power)) * getsUsed;
  return 10 ** (Math.min(turned.up, Math.max(turned.down, missing)) / 20);
}

/** From this height the whole country is seen, and what is heard is the sea round it. */
const high = { from: 45, to: 110 } as const;

/** What is heard from a place, at this hour and with this weather. */
export function listenFrom(listener: Listener, now: SoundOfNow): Heards {
  const { night, rain, wind, mist, festival, band, arc, duel, cheers } = now;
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
  const all: Heards = {
    // There is sea on three sides, and it is heard on its coast and from very high
    sea: { ...sea, volume: Math.max(sea.volume, 0.3 * soft((listener.y - high.from) / high.to)) },
    // The higher, the more wind there is
    wind: everywhere(0.05 + wind * 0.75 + Math.min(0.3, listener.y / 420)),
    rain: everywhere(rain),
    gulls: of('gulls', day * quiet * 0.7),
    birds: of('birds', day * quiet * 0.8),
    crickets: of('crickets', night * quiet),
    fountain: of('fountain'),
    party: of('party', band ? 1 : 0),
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
    people:
      festival === 'grape-harvest' && hear(listener, harvesters).volume > 0
        ? hear(listener, harvesters)
        : of('people', day * (1 - rain)),
    furancho: of('furancho', 0.55 + day * 0.45),
    bagpipe: of('bagpipe', day * (1 - Math.min(1, rain * 2))),
    // They go up with the ball. What they shout at a goal is apart. They are heard from near, and from there they are many
    stadium: of('stadium', rain < 0.8 ? 1.5 + cheers * 0.2 : 0),
    mill: of('mill'),
    antenna: of('antenna', 0.6 + night * 0.4),
    salon: of('salon', day),
    workshop: of('workshop'),
    christmas: of('christmas', festival === 'christmas' ? 0.85 + night * 0.15 : 0),
  };
  const swords = duel ? hear(listener, [duelPlace]).volume : 0;
  return mix(all, { ...all, welding: of('welding') }, swords);
}
