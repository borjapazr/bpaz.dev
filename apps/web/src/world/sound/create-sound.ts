import { createEarshot } from '../domain/earshot.ts';
import {
  type Heard,
  type HeardScore,
  type Listener,
  listenFrom,
  type SoundOfNow,
  throughTheDoor,
} from '../domain/listening.ts';
import {
  type MomentId,
  type Score,
  type ScoreId,
  type SoundId,
  soundIds,
  turned,
} from '../domain/soundscape.ts';
import { createBirds, createCows, createCrickets, createGulls } from './animals.ts';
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
import { createFire, createFountain, createRain, createSea, createWind } from './weather.ts';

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
/** A sound that is cut in the middle leaves a beep behind. In this time nobody hears that it goes, in seconds. */
const goesAway = 0.02;
/** What goes on and off at once needs a hand as fast as itself, in seconds. */
const hands: Partial<Readonly<Record<SoundId, number>>> = { welding: 0.03 };
const usualHand = 0.35;
/** What is turned on now and then in a place, and off again: how many seconds go by between one time and the next. */
const nowAndThen = { salon: { moment: 'dryer', least: 14, most: 30 } } as const satisfies Partial<
  Record<SoundId, { moment: MomentId; least: number; most: number }>
>;
/** Places with a wall and a door: from afar only what goes through it is heard. */
const closed: ReadonlySet<SoundId> = new Set(['club']);
/** Below this nobody hears it: it is not worth working for. */
const silence = 0.004;
/** And to ask for a file it has to be heard for real, and not guessed behind the rest: it is a fifth of a megabyte. */
const worthBringing = 0.025;
/** Who is watching a scene hears its music over everything else, and all of them the same: some nine decibels over a place. */
const music = 0.85;
/** What is left of the map while all of its music is heard, and how fast one gives way to the other, in seconds. */
const underMusic = 0.3;
const givesWay = 0.4;
/** Its first note is part of what is seen: it does not come little by little. In seconds. */
const arrivesIn = 0.08;
/** Seconds before the end of a piece when the map comes back: what is left of it is its last chord. */
const lastChord = 2.5;

interface Speaking {
  voice: Voice;
  loud: number;
  readonly gain: GainNode;
  readonly side: StereoPannerNode;
  readonly door: BiquadFilterNode | null;
}

export interface Sound {
  /**
   * Where the visitor is, and what is happening there. A few times a second is enough. If they are on their way to somewhere,
   * what is heard there is asked for now, and it is there when they arrive.
   */
  listen(listener: Listener, now: SoundOfNow, next?: Listener | null): void;
  /** Something has happened: how it is heard from here, and how big it was. */
  once(moment: MomentId, heard: Heard, strength: number): void;
  /** Something is going to happen in a moment, and it only happens once. Done when it is ready to be heard. */
  prepare(what: MomentId | ScoreId): Promise<void>;
  /** The files that may be needed later, or never: what only sounds when something happens. */
  later(isWithMusic: boolean): Promise<readonly string[]>;
  /** The music of what goes on, and how much of it is heard from here. Null when there is nothing to accompany. */
  accompany(music: HeardScore | null): void;
  /** Somebody has found something: a few notes, the first time and never again. */
  chime(): void;
  /** Who leaves the page takes the sound with them, and finds it again when they come back. */
  rest(isResting: boolean): void;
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
  const speaking = new Map<SoundId, Speaking>();
  const earshot = createEarshot<SoundId>();
  let recordings: Recordings | null = null;
  let playing: ReturnType<typeof play> | null = null;
  let isAway = false;
  /** When she will turn it on. Whoever has just come hears the scissors first. */
  let turnsOn = Infinity;
  const opening = openRecordings(context);
  void (async () => {
    recordings = await opening;
  })();

  /** A voice is made the first time that somebody can hear it. */
  function speak(id: SoundId) {
    const known = speaking.get(id);
    if (known) return known;
    const gain = new GainNode(context, { gain: 0 });
    const side = new StereoPannerNode(context);
    const door = closed.has(id)
      ? new BiquadFilterNode(context, { type: 'lowpass', frequency: throughTheDoor(0), Q: 0.4 })
      : null;
    (door ? gain.connect(door) : gain).connect(side).connect(map);
    const [create, loud] = voices[id];
    const make = () => create({ context, noises, out: gain });
    const isRecorded = recordings?.has(id) ?? false;
    // Recordings come as loud as they have to be
    const one: Speaking = isRecorded
      ? { voice: {}, loud: 1, gain, side, door }
      : { voice: make(), loud, gain, side, door };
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

  /** Nobody has heard it for a while. Its file is still in the browser, and opening it again takes a moment. */
  function hush(id: SoundId): void {
    const one = speaking.get(id);
    if (!one?.voice.stop) return;
    speaking.delete(id);
    one.voice.stop();
    for (const node of [one.gain, one.door, one.side]) node?.disconnect();
    recordings?.forget(id);
  }

  /** It arrives when it arrives, and then it goes on from where the scene is. */
  function play({ id, since }: Score) {
    const startedAt = context.currentTime - since;
    const gain = new GainNode(context, { gain: 0 });
    gain.connect(out);
    let isOver = false;
    let source: AudioBufferSourceNode | null = null;
    let lasts = 0;
    void (async () => {
      const buffer = await recordings?.score(id);
      const from = Math.max(0, context.currentTime - startedAt);
      if (!buffer || isOver || from > buffer.duration) return;
      source = new AudioBufferSourceNode(context, { buffer });
      source.connect(gain);
      source.start(0, from);
      lasts = buffer.duration;
    })();
    return {
      id,
      /** It is as near as its scene, and the map gives way to what is heard of it. */
      be(volume: number) {
        if (!source) return;
        const { currentTime } = context;
        const isLastChord = currentTime - startedAt > lasts - lastChord;
        gain.gain.setTargetAtTime(music * volume, currentTime, arrivesIn);
        map.gain.setTargetAtTime(
          isLastChord ? 1 : 1 - (1 - underMusic) * volume,
          currentTime,
          isLastChord ? givesWay * 3 : givesWay,
        );
      },
      stop() {
        isOver = true;
        gain.gain.setTargetAtTime(0, context.currentTime, givesWay);
        map.gain.setTargetAtTime(1, context.currentTime, givesWay);
        setTimeout(() => {
          source?.stop();
          gain.disconnect();
          recordings?.forget(id);
        }, givesWay * 6000);
      },
    };
  }

  function once(moment: MomentId, { volume, side }: Heard, strength: number): void {
    if (volume < silence) return;
    const place = new StereoPannerNode(context, { pan: side });
    place.connect(out);
    const loud = Math.min(1, volume * strength * 1.4);
    void (async () => {
      if (await recordings?.play(moment, place, loud)) return;
      moments[moment]({ context, noises, out: place }, loud);
    })();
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
    listen(listener, now, next) {
      // A moment, to know what has been recorded
      if (!recordings) return;
      const heard = listenFrom(listener, now);
      const soon = next ? listenFrom(next, now) : heard;
      const { currentTime } = context;
      for (const id of soundIds) {
        const { volume, side } = heard[id];
        const least = speaking.has(id) ? silence : worthBringing;
        const isWanted = volume >= least || soon[id].volume >= worthBringing;
        const said = earshot.look(id, isWanted, currentTime);
        if (said === 'can-go') hush(id);
        if (said !== 'has-to-be-here') continue;
        const one = speak(id);
        one.gain.gain.setTargetAtTime(
          volume < silence ? 0 : volume * one.loud * turned(id),
          currentTime,
          hands[id] ?? usualHand,
        );
        one.side.pan.setTargetAtTime(side, currentTime, 0.35);
        one.door?.frequency.setTargetAtTime(throughTheDoor(volume), currentTime, usualHand);
        if (volume >= silence) one.voice.turn?.(currentTime, volume);
      }
      turnOnAndOff(heard.salon);
    },
    once,
    async prepare(what) {
      await recordings?.prepare(what);
    },
    async later(isWithMusic) {
      return (await opening).later(isWithMusic);
    },
    accompany(heard) {
      if (!recordings) return;
      const wanted = heard && heard.volume >= silence ? heard : null;
      if (wanted?.score.id !== playing?.id) {
        playing?.stop();
        playing = wanted && play(wanted.score);
      }
      playing?.be(wanted?.volume ?? 0);
    },
    chime() {
      // Whoever is watching a scene already has its music
      if (!playing) once('found', { volume: 1, side: 0 }, 0.7);
    },
    rest(isResting) {
      if (isResting === isAway) return;
      isAway = isResting;
      const { currentTime } = context;
      out.gain.cancelScheduledValues(currentTime);
      if (isResting) {
        out.gain.setValueAtTime(out.gain.value, currentTime);
        out.gain.linearRampToValueAtTime(0, currentTime + goesAway);
      } else out.gain.setTargetAtTime(master, currentTime, 0.3);
    },
    stop() {
      out.gain.setTargetAtTime(0, context.currentTime, 0.18);
      setTimeout(() => {
        void context.close();
      }, 900);
    },
  };
}
