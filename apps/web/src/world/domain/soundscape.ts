import type { Point3 } from './camera.ts';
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
 * And how loud each one is heard in its own place, in LUFS. From the disco to a harbour at night there were twenty
 * decibels, and whoever turned it up for one jumped from the chair with the other. What has a tune goes a bit over what
 * has none, and the air under both.
 */
const inItsPlace: Readonly<Record<SoundId, number>> = {
  sea: -28.5,
  wind: -30,
  rain: -30.5,
  gulls: -31,
  birds: -31.5,
  crickets: -32,
  fountain: -29,
  party: -26,
  club: -26,
  fire: -28,
  cowbells: -28,
  welding: -28,
  cows: -29,
  harbour: -29.5,
  shipyard: -29.5,
  traffic: -30,
  people: -29.5,
  furancho: -28.5,
  bagpipe: -27,
  stadium: -28,
  mill: -28.5,
  antenna: -28.5,
  salon: -29.5,
  workshop: -29.5,
  christmas: -27,
};
/** What each one is turned for that. It never changes: what is far goes down, and nothing brings it up again. */
export const turned = (id: SoundId): number => 10 ** ((inItsPlace[id] - howLoud[id]) / 20);

/**
 * How long the end of a place and its next beginning sound at the same time, in seconds. What has a beat is cut for the
 * beat to go on: `tools/sound/orders.ts`.
 */
export const overlap = 1.4;

/** Something of the map that is heard, and from where. */
export interface Source extends Point3 {
  /**
   * As near as this, in metres, it is heard whole: it is how far it is for who goes to see its place. From there on it goes
   * down, and all of them go down alike: `listening.ts`.
   */
  readonly whole: number;
}

export const at = (x: number, y: number, z: number, whole: number): Source => ({ x, y, z, whole });

/** Where each one is born. The sea is heard from the whole coast, and these are some of its beaches. */
export const sources: Readonly<Partial<Record<SoundId, readonly Source[]>>> = {
  sea: [
    at(-56, 0, 4, 22),
    at(-48, 0, -30, 19),
    at(-44, 0, 26, 18),
    at(-38, 0, 50, 15),
    at(48, 0, -94, 18),
    at(24, 0, -76, 14),
    at(-14, 0, 66, 13),
  ],
  gulls: [at(-54, 10, 9, 13), at(-36, 5, 48, 13), at(46, 10, -84, 13)],
  birds: [
    at(50, 6, -8, 20),
    at(20, 6, 0, 17),
    at(76, 6, -22, 16),
    at(70, 9, 30, 20),
    at(28, 10, 60, 18),
  ],
  crickets: [
    at(54, 5, -2, 20),
    at(70, 9, 30, 20),
    at(14, 5, -12, 20),
    at(12, 6, 11, 18),
    at(14, 9, 66, 16),
  ],
  fountain: [at(38.4, 5.4, -2.4, 5)],
  party: [at(80, 7, -26, 8.5)],
  club: [at(26.1, 6, -20.3, 4.5)],
  welding: [at(joint.x, joint.y, joint.z, 4)],
  cows: [at(50, 5.5, -11.4, 7), at(63, 5.2, -1, 8.5), at(-6, 5, 5, 8)],
  // Water against the stone, ropes, and the tackle of the sailing boats. Also where the boat of the Sil ties up
  harbour: [
    at(-39.5, 0.8, 11.5, 6),
    at(46, 1, -67, 13),
    // The castle, with water on three of its sides
    at(52, 1, -63, 7),
    at(-30, 0.5, 40, 7),
    at(66, 5.2, 35.7, 10),
  ],
  shipyard: [at(-24, 3, 51, 10)],
  traffic: [
    at(18, 5, -24, 5),
    at(-7, 3.5, 57, 8),
    at(35, 3.5, -57, 5),
    at(17.5, 4.5, 4.8, 4),
    at(1, 7, 33, 10),
    at(-26, 5, -13, 11),
    at(-18, 4, -27, 12),
  ],
  // The Obradoiro, the square of Ordes, María Pita, the centre of Vigo, its campus and the door of Plexus
  people: [
    at(8, 6.4, 16, 10),
    at(15.5, 5.6, -20, 10),
    at(37, 4, -61, 17),
    at(-14, 3, 57, 12),
    at(9.5, 9, 69, 14),
    at(27, 4.6, 10, 6),
  ],
  furancho: [at(-9.4, 2.6, 29.4, 4.5)],
  bagpipe: [at(4.6, 6.6, 15.2, 11)],
  stadium: stadiums.map(({ at: { x, y, z }, size }) => at(x, y + 1, z, 4 + size * 5)),
  mill: [at(52.2, 4.6, 9.3, 5)],
  antenna: [at(77, 16, 42.6, 9)],
  salon: [at(38.8, 5.6, -24.8, 5)],
  workshop: [at(23.5, 5, -8.6, 4)],
  christmas: [at(-11.5, 5, 52, 12)],
};
/** Those who pick grapes talk from one row to another. */
export const harvesters = at(66, 8, 30.5, 10);
/** The ones of the cowbells go round the square. */
export const carnival = at(39.5, 5, 2.7, 9);
/** From as near as this a bonfire is heard whole, for each metre of it. */
export const ofAFire = 9;

/** What is heard once, when it happens, and from how near it is heard whole. In metres. */
export const moments = {
  stone: 9,
  breath: 18,
  splash: 10,
  takeOff: 14,
  ball: 6,
  clash: 5,
  roar: 9,
  step: 5,
  shoot: 5,
  kick: 6,
  whistle: 9,
  goal: 9,
  miss: 9,
  outboards: 8,
  dryer: 5,
  saucer: 14,
  beam: 14,
  rumble: 16,
  // The one of the lighthouse, when there is fog
  foghorn: 17,
  // The cruise ship that goes by behind A Coruña: what gets of it to the coast
  horn: 15,
  // A light of the hórreo that comes on
  glass: 5,
  sails: 16,
  firework: 35,
  // It falls outside of the map, and all of it hears it
  thunder: 700,
  // Of nowhere on the map: it is only of who has found something
  found: 1,
} as const;
export type MomentId = keyof typeof moments;
/** These are of the sky, or of whoever listens: nothing that is nearer covers them. */
export const ofEverybody: ReadonlySet<MomentId> = new Set(['firework', 'thunder', 'found']);

/** Music of the scenes of the map. */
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
export interface Score {
  readonly id: ScoreId;
  /** How many seconds of it have gone. */
  readonly since: number;
  /** Where its scene is. Null when the camera follows it, or it is in the sky: then it goes with who watches. */
  readonly from: readonly Source[] | null;
}
