import type { SecretId } from '@bpaz/contracts';

import {
  type Heard,
  type Listener,
  listenFrom,
  type MomentId,
  type Score,
  type ScoreId,
  type SoundId,
  soundIds,
  type SoundOfNow,
} from '../domain/soundscape.ts';
import { createBirds, createCows, createCrickets, createGulls } from './animals.ts';
import { createMotifs } from './create-motifs.ts';
import { moments } from './moments.ts';
import { createNoises } from './noise.ts';
import {
  createBagpipe,
  createChristmas,
  createClub,
  createCowbells,
  createParty,
} from './people.ts';
import {
  createAntenna,
  createFurancho,
  createHarbour,
  createMill,
  createPeople,
  createSalon,
  createShipyard,
  createStadium,
  createTraffic,
  createWelding,
  createWorkshop,
} from './places.ts';
import { openRecordings, type Recordings } from './recordings.ts';
import type { CreateVoice, Voice } from './tools.ts';
import {
  createFire,
  createFoghorn,
  createFountain,
  createRain,
  createSea,
  createWind,
} from './weather.ts';

/** How each one is made, and how loud it is next to the rest when it is right beside. */
const voices: Readonly<Record<SoundId, readonly [create: CreateVoice, loud: number]>> = {
  sea: [createSea, 1],
  wind: [createWind, 0.75],
  rain: [createRain, 0.9],
  gulls: [createGulls, 1.5],
  birds: [createBirds, 2.8],
  crickets: [createCrickets, 1.8],
  fountain: [createFountain, 1.4],
  party: [createParty, 1],
  club: [createClub, 1.2],
  fire: [createFire, 0.9],
  cowbells: [createCowbells, 2.4],
  foghorn: [createFoghorn, 1.1],
  welding: [createWelding, 1.4],
  cows: [createCows, 1.7],
  harbour: [createHarbour, 4.6],
  shipyard: [createShipyard, 0.8],
  traffic: [createTraffic, 1],
  people: [createPeople, 2.3],
  furancho: [createFurancho, 2.2],
  bagpipe: [createBagpipe, 0.6],
  stadium: [createStadium, 0.9],
  mill: [createMill, 0.9],
  antenna: [createAntenna, 0.36],
  salon: [createSalon, 1.7],
  workshop: [createWorkshop, 5],
  christmas: [createChristmas, 1.6],
};
const master = 0.7;
/** What goes on and off at once needs a hand as fast as itself, in seconds. */
const hands: Partial<Readonly<Record<SoundId, number>>> = { welding: 0.03 };
const usualHand = 0.35;
/** What is turned on now and then in a place, and off again: how many seconds go by between one time and the next. */
const nowAndThen = { salon: { moment: 'dryer', least: 14, most: 30 } } as const satisfies Partial<
  Record<SoundId, { moment: MomentId; least: number; most: number }>
>;
/** Below this nobody hears it: it is not worth working for. */
const silence = 0.004;
/** What is left of the map while there is music, and how fast one gives way to the other, in seconds. */
const underMusic = 0.3;
/** And while a secret says that it has been found, which is only a few notes. */
const underMotif = 0.45;
const givesWay = 0.4;

interface Speaking {
  voice: Voice;
  loud: number;
  readonly gain: GainNode;
  readonly side: StereoPannerNode;
}

export interface Sound {
  /** Where the visitor is, and what is happening there. A few times a second is enough. */
  listen(listener: Listener, now: SoundOfNow): void;
  /** Something has happened: how it is heard from here, and how big it was. */
  once(moment: MomentId, heard: Heard, strength: number): void;
  /** Something is going to happen in a moment, and it only happens once. Done when it is ready to be heard. */
  prepare(what: MomentId | ScoreId): Promise<void>;
  /** The music of what is being watched. Null when there is nothing to accompany. */
  accompany(score: Score | null): void;
  /** Somebody has found a secret: a few notes that are only of that one. */
  sing(secret: SecretId): void;
  /** Goes quiet little by little, and leaves nothing working. */
  stop(): void;
}

/**
 * The sound of the map. What has been recorded is played; everything else is made on the spot, with noise
 * and pitches carved until they sound like the sea, the rain or a band far away.
 */
export function createSound(context: AudioContext): Sound {
  const out = new GainNode(context, { gain: 0 });
  // If everything speaks at once, nobody has to jump from the chair
  const roof = new DynamicsCompressorNode(context, { threshold: -14, ratio: 6, attack: 0.01 });
  out.connect(roof).connect(context.destination);
  out.gain.setTargetAtTime(master, context.currentTime, 0.7);
  const map = new GainNode(context);
  map.connect(out);
  const noises = createNoises(context);
  const motifs = createMotifs(context, out);
  /** Until when the last one is singing. Whoever presses ten times hears it once. */
  let sings = 0;
  const speaking = new Map<SoundId, Speaking>();
  let recordings: Recordings | null = null;
  let playing: { readonly id: ScoreId; stop(): void } | null = null;
  /** When she will turn it on. Whoever has just come hears the scissors first. */
  let turnsOn = Infinity;
  void (async () => {
    recordings = await openRecordings(context);
  })();

  /** A voice is made the first time that somebody can hear it. */
  function speak(id: SoundId) {
    const known = speaking.get(id);
    if (known) return known;
    const gain = new GainNode(context, { gain: 0 });
    const side = new StereoPannerNode(context);
    gain.connect(side).connect(map);
    const [create, loud] = voices[id];
    const make = () => create({ context, noises, out: gain });
    const isRecorded = recordings?.has(id) ?? false;
    // Recordings come as loud as they have to be
    const one: Speaking = isRecorded
      ? { voice: {}, loud: 1, gain, side }
      : { voice: make(), loud, gain, side };
    speaking.set(id, one);
    if (isRecorded) {
      void (async () => {
        const recorded = await recordings?.loop(id, gain);
        if (!recorded) one.loud = loud;
        one.voice = recorded ?? make();
      })();
    }
    return one;
  }

  /** It arrives when it arrives, and then it goes on from where the scene is. */
  function play({ id, since }: Score) {
    const startedAt = context.currentTime - since;
    const gain = new GainNode(context, { gain: 0 });
    gain.connect(out);
    let isOver = false;
    void (async () => {
      const buffer = await recordings?.score(id);
      const from = Math.max(0, context.currentTime - startedAt);
      if (!buffer || isOver || from > buffer.duration) return;
      const source = new AudioBufferSourceNode(context, { buffer });
      source.connect(gain);
      source.start(0, from);
      gain.gain.setTargetAtTime(1, context.currentTime, 0.08);
      map.gain.setTargetAtTime(underMusic, context.currentTime, givesWay);
    })();
    return {
      id,
      stop() {
        isOver = true;
        gain.gain.setTargetAtTime(0, context.currentTime, givesWay);
        map.gain.setTargetAtTime(1, context.currentTime, givesWay);
        setTimeout(() => {
          gain.disconnect();
        }, givesWay * 6000);
      },
    };
  }

  function once(moment: MomentId, { volume, side }: Heard, strength: number): void {
    if (volume < silence) return;
    const place = new StereoPannerNode(context, { pan: side });
    place.connect(out);
    const loud = Math.min(1, volume * strength * 1.4);
    if (recordings?.play(moment, place, loud)) return;
    moments[moment]({ context, noises, out: place }, loud);
  }

  /** A dryer that is always on is a noise. One that goes on and off is a hairdresser's. */
  function turnOnAndOff(salon: Heard): void {
    const { moment, least, most } = nowAndThen.salon;
    const { currentTime } = context;
    if (salon.volume < 0.06) turnsOn = Infinity;
    else if (turnsOn === Infinity) {
      turnsOn = currentTime + 5 + Math.random() * 5;
      void recordings?.prepare(moment);
    } else if (currentTime > turnsOn) {
      once(moment, salon, 1);
      turnsOn = currentTime + least + Math.random() * (most - least);
    }
  }

  return {
    listen(listener, now) {
      // A moment, to know what has been recorded
      if (!recordings) return;
      const heard = listenFrom(listener, now);
      const { currentTime } = context;
      for (const id of soundIds) {
        const { volume, side } = heard[id];
        if (volume < silence && !speaking.has(id)) continue;
        const one = speak(id);
        one.gain.gain.setTargetAtTime(
          volume < silence ? 0 : volume * one.loud,
          currentTime,
          hands[id] ?? usualHand,
        );
        one.side.pan.setTargetAtTime(side, currentTime, 0.35);
        if (volume >= silence) one.voice.turn?.(currentTime, volume);
      }
      turnOnAndOff(heard.salon);
    },
    once,
    async prepare(what) {
      await recordings?.prepare(what);
    },
    accompany(score) {
      if (!recordings || score?.id === playing?.id) return;
      playing?.stop();
      playing = score && play(score);
    },
    sing(secret) {
      const { currentTime } = context;
      // The ones with a whole piece of music do not need it
      if (playing || currentTime < sings) return;
      const lasts = motifs.play(secret);
      if (lasts === 0) return;
      sings = currentTime + lasts;
      map.gain.setTargetAtTime(underMotif, currentTime, 0.12);
      map.gain.setTargetAtTime(1, sings, givesWay * 1.5);
    },
    stop() {
      out.gain.setTargetAtTime(0, context.currentTime, 0.18);
      setTimeout(() => {
        void context.close();
      }, 900);
    },
  };
}
