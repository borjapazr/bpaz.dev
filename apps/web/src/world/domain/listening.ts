import { fires } from '@bpaz/map-data';

import type { Point3 } from './camera.ts';
import {
  at,
  carnival,
  harvesters,
  type MomentId,
  moments,
  ofAFire,
  ofEverybody,
  type Score,
  type SoundId,
  soundIds,
  type Source,
  sources,
} from './soundscape.ts';

/*
 * One rule for everything that sounds: places, blows and the music of the scenes.
 *
 * 1. What one looks at is what one hears. How far a thing is counts from there, and with it from how far one is looking.
 * 2. Each thing is heard whole by who goes to see its place. From there on it goes down, and at `gone` times as far there
 *    is nothing left of it.
 * 3. An ear is only one, and the nearest thing keeps it. What is as near gets half of it, and what is twice as far next to
 *    nothing. So there is one in front and at most another one behind. The air goes under them, and where nothing happens
 *    it is all that there is.
 */

/** Who listens: where their ear is, which way their right hand is and what they look at. */
export interface Listener extends Point3 {
  readonly right: { readonly x: number; readonly z: number };
  readonly looks: Point3;
}

export interface SoundOfNow {
  /** All of them from 0 to 1. */
  readonly night: number;
  readonly rain: number;
  readonly wind: number;
  readonly festival: string | null;
  /** The band is on the stage. */
  readonly band: boolean;
  /** How strong the arc of who welds is at this moment. Null when he is not at work. */
  readonly arc: number | null;
  /** Where something goes on that has sounds of its own: for who looks at it, the rest of the map gives way. */
  readonly scenes: readonly Source[];
  /** How loud the people of the nearest stadium are, from 0 to 1. */
  readonly cheers: number;
}

export interface Heard {
  /** From 0, nothing, to 1, right beside it. */
  readonly volume: number;
  /** From -1, on the left, to 1, on the right. */
  readonly side: number;
}
export type Heards = Readonly<Record<SoundId, Heard>>;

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

const clamp = (value: number) => Math.min(1, Math.max(0, value));
const soft = (value: number) => {
  const amount = clamp(value);
  return amount * amount * (3 - 2 * amount);
};

/** So many times farther than where it is whole, there is nothing left of a sound. */
export const gone = 3;
/** How much is heard of something at so many metres. At twice as far it has gone down twelve decibels, and then faster. */
export const nearness = (away: number, whole: number): number =>
  (1 - clamp((away / whole - 1) / (gone - 1))) ** 2;

/** What gets here of a sound. */
interface Reached extends Heard {
  /** How near it is, whether it is sounding at this moment or not. */
  readonly near: number;
  /** How much it asks for the ear. What counts is to be near, and not to be loud from far away. */
  readonly claim: number;
}
const nothing: Reached = { volume: 0, side: 0, near: 0, claim: 0 };
/** Nobody looks at anything with more care than this, in metres. */
const care = 2;
/** From how far somebody looks, as the ear counts it. */
const lensOf = ({ x, y, z, looks }: Listener) => Math.hypot(looks.x - x, looks.y - y, looks.z - z);

/** How something gets here that comes from several places at once: the one that asks the most is the one that is heard. */
function reach(listener: Listener, from: readonly Source[]): Reached {
  const { looks, right } = listener;
  const lens = lensOf(listener);
  let heard = nothing;
  for (const { x, y, z, whole } of from) {
    const aside = Math.hypot(x - looks.x, y - looks.y, z - looks.z);
    const near = nearness(Math.hypot(aside, lens), whole);
    const claim = near / (aside + care);
    if (claim <= heard.claim) continue;
    const [east, south] = [x - listener.x, z - listener.z];
    const side = ((east * right.x + south * right.z) / Math.max(4, Math.hypot(east, south))) * 0.7;
    heard = { volume: near, side, near, claim };
  }
  return heard;
}

/** What is between one thing and another. The rest says where one is. */
const air: ReadonlySet<SoundId> = new Set(['sea', 'wind', 'gulls', 'birds', 'crickets']);
/** What falls on everything, and nobody lowers it. */
const weather: ReadonlySet<SoundId> = new Set(['rain']);
/** What is behind anything else that has something to say: a street, a quay, people who talk. */
const murmurs: ReadonlySet<SoundId> = new Set(['harbour', 'shipyard', 'traffic', 'people']);
const voices = soundIds.filter((id) => !air.has(id) && !weather.has(id));

const everywhere = (volume: number): Reached => ({ ...nothing, volume: clamp(volume) });

/** Looking from this far on, the whole country is seen, and what is heard is the sea round it. */
const country = { from: 24, to: 60 } as const;
const isAllOfIt = (listener: Listener) =>
  soft((lensOf(listener) - country.from) / (country.to - country.from));

/** All that gets to a place, before anything gives way to anything. */
function gather(listener: Listener, now: SoundOfNow): Readonly<Record<SoundId, Reached>> {
  const { night, rain, wind, festival, band, arc, cheers } = now;
  const day = 1 - night;
  const quiet = 1 - Math.min(1, rain + Math.max(0, wind - 0.4));
  /** `could` is how much there would be of it if it did not stop to breathe. */
  const of = (id: SoundId, amount = 1, could = amount): Reached => {
    const { side, near, claim } = reach(listener, sources[id] ?? []);
    const there = clamp(could);
    return { volume: clamp(near * amount), side, near: near * there, claim: claim * there };
  };
  const burning =
    festival === 'san-juan' || festival === 'magosto'
      ? fires[festival].map(([x, y, z, size]) => at(x, y, z, ofAFire * size))
      : [];
  const amongVines = festival === 'grape-harvest' ? reach(listener, [harvesters]) : nothing;
  const sea = of('sea', 0.8 + wind * 0.5);
  return {
    // There is sea on three sides, and it is heard on its coast and from very far
    sea: { ...sea, volume: Math.max(sea.volume, 0.42 * isAllOfIt(listener)) },
    // The higher, the more wind there is. Also on a calm day: a bird stops to breathe, and between two of them there was nothing
    wind: everywhere(0.22 + wind * 0.7 + Math.min(0.08, listener.y / 600)),
    rain: everywhere(rain),
    gulls: of('gulls', day * quiet),
    birds: of('birds', day * quiet),
    crickets: of('crickets', night * quiet),
    fountain: of('fountain'),
    party: of('party', band ? 1 : 0),
    club: of('club', night),
    fire: reach(listener, burning),
    cowbells: reach(listener, festival === 'carnival' ? [carnival] : []),
    // Under his roof he does not mind if it rains. He stops to look, and nobody else comes and goes with his arc
    welding: arc === null ? nothing : of('welding', arc, 1),
    cows: of('cows', 0.5 + day * 0.5),
    // At night there is nobody on the quay, and the water is heard better
    harbour: of('harbour', 0.8 + night * 0.35 + wind * 0.5),
    shipyard: of('shipyard', day),
    traffic: of('traffic', 0.45 + day * 0.55),
    people: amongVines.volume > 0 ? amongVines : of('people', day * (1 - rain)),
    furancho: of('furancho', 0.6 + day * 0.4),
    bagpipe: of('bagpipe', day * (1 - Math.min(1, rain * 2))),
    // They go up with the ball. What they shout at a goal is apart
    stadium: of('stadium', rain < 0.8 ? 0.8 + cheers * 0.2 : 0),
    mill: of('mill'),
    antenna: of('antenna', 0.7 + night * 0.3),
    salon: of('salon', day),
    workshop: of('workshop'),
    christmas: of('christmas', festival === 'christmas' ? 0.85 + night * 0.15 : 0),
  };
}

/** How hard the nearest one holds the ear: of what is a quarter farther there is less than half. */
const holds = 4;
/** What a murmur asks for, next to what has something to say. */
const ofAMurmur = 0.5;
/** Less than this part of an ear is not something behind: it is dirt. */
const dirt = 0.08;

/** How the ear of who listens is shared out: a part for each voice, and one for the scene that is being watched. */
interface Shares {
  of(id: SoundId): number;
  readonly scene: number;
}
function shareOut(all: Readonly<Record<SoundId, Reached>>, watched: number): Shares {
  const asks = (id: SoundId) => (all[id].claim * (murmurs.has(id) ? ofAMurmur : 1)) ** holds;
  const [first = 0, , third = 0] = voices.map(asks).toSorted((one, other) => other - one);
  const scene = watched ** holds;
  // Three at once are a crowd. The third one has nothing, and what it asks for is taken from the others too: like this
  // nobody hears one of them go when another one comes
  const left = (id: SoundId) => Math.max(0, asks(id) - third);
  const ear =
    scene +
    Math.max(
      first / 2,
      voices.reduce((sum, id) => sum + left(id), 0),
    );
  if (ear === 0) return { of: () => 0, scene: 0 };
  return {
    of(id) {
      const part = left(id) / ear;
      return part * soft(part / dirt);
    },
    scene: scene / ear,
  };
}

/** What is heard from a place, at this hour and with this weather. */
export function listenFrom(listener: Listener, now: SoundOfNow): Heards {
  const all = gather(listener, now);
  const scene = reach(listener, now.scenes);
  const shares = shareOut(all, scene.claim);
  const taken = (ids: readonly SoundId[]) =>
    ids.reduce((sum, id) => sum + all[id].near * shares.of(id), 0);
  const front = taken(voices.filter((id) => !murmurs.has(id))) + scene.near * shares.scene;
  const behind = taken([...murmurs]);
  // Who has something to say is heard over the air, and a murmur is heard among it
  const ofTheAir = (1 - 0.76 * soft(front / 0.8)) * (1 - 0.3 * soft(behind / 0.8));
  const left = (id: SoundId) => {
    if (weather.has(id)) return 1;
    return air.has(id) ? ofTheAir : shares.of(id);
  };
  const heard: Record<SoundId, Heard> = { ...all };
  for (const id of soundIds) {
    const { volume, side } = all[id];
    heard[id] = { volume: volume * left(id), side };
  }
  return heard;
}

/** What is heard over a voice because it is part of it. */
const partOf: Partial<Readonly<Record<MomentId, SoundId>>> = {
  whistle: 'stadium',
  goal: 'stadium',
  miss: 'stadium',
  ball: 'stadium',
  dryer: 'salon',
};

/** The same rule for what happens once: it shares the ear with whatever has something to say, and it is over the murmurs. */
export function hearOnce(
  listener: Listener,
  now: SoundOfNow,
  moment: MomentId,
  { x, y, z }: Point3,
): Heard {
  const { volume, side, claim } = reach(listener, [at(x, y, z, moments[moment])]);
  if (volume === 0 || ofEverybody.has(moment)) return { volume, side };
  const all = gather(listener, now);
  const others = voices.filter((id) => !murmurs.has(id) && id !== partOf[moment]);
  const nearest = Math.max(0, ...others.map((id) => all[id].claim)) ** holds;
  return { volume: (volume * claim ** holds) / (claim ** holds + nearest), side };
}

export interface HeardScore {
  readonly score: Score;
  readonly volume: number;
}
/**
 * And for the music of a scene, that stays with its scene when whoever pressed it goes on. If there are two at once, only
 * the nearest one.
 */
export function hearMusic(
  listener: Listener,
  now: SoundOfNow,
  scores: readonly Score[],
): HeardScore | null {
  let heard: HeardScore | null = null;
  for (const score of scores) {
    const { near, claim } = reach(listener, score.from ?? []);
    const volume = score.from ? near * shareOut(gather(listener, now), claim).scene : 1;
    if (volume > (heard?.volume ?? 0)) heard = { score, volume };
  }
  return heard;
}

/**
 * What gets through the wall of a place that is closed, in hertz, for whoever hears it with this volume. From the street
 * there is only its bass, and at the door all of it.
 */
export function throughTheDoor(volume: number): number {
  const [closed, open] = [420, 16_000];
  return closed * (open / closed) ** soft(volume / 0.62);
}
