import {
  type Heard,
  type Listener,
  listenFrom,
  type MomentId,
  type SoundId,
  soundIds,
  type SoundOfNow,
} from '../domain/soundscape.ts';
import { createBirds, createCrickets, createGulls } from './animals.ts';
import { moments } from './moments.ts';
import { createNoises } from './noise.ts';
import { createClub, createCowbells, createParty } from './people.ts';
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
};
const master = 0.7;
/** Below this nobody hears it: it is not worth working for. */
const silence = 0.004;

export interface Sound {
  /** Where the visitor is, and what is happening there. A few times a second is enough. */
  listen(listener: Listener, now: SoundOfNow): void;
  /** Something has happened: how it is heard from here, and how big it was. */
  once(moment: MomentId, heard: Heard, strength: number): void;
  /** Goes quiet little by little, and leaves nothing working. */
  stop(): void;
}

/**
 * The sound of the map, made on the spot: no file travels, and there is no licence to ask for. Every
 * voice is noise and pitches carved until they sound like the sea, the rain or a band far away.
 */
export function createSound(context: AudioContext): Sound {
  const out = new GainNode(context, { gain: 0 });
  // If everything speaks at once, nobody has to jump from the chair
  const roof = new DynamicsCompressorNode(context, { threshold: -14, ratio: 6, attack: 0.01 });
  out.connect(roof).connect(context.destination);
  out.gain.setTargetAtTime(master, context.currentTime, 0.7);
  const noises = createNoises(context);
  const speaking = new Map<SoundId, { voice: Voice; gain: GainNode; side: StereoPannerNode }>();

  /** A voice is made the first time that somebody can hear it. */
  function speak(id: SoundId) {
    const known = speaking.get(id);
    if (known) return known;
    const gain = new GainNode(context, { gain: 0 });
    const side = new StereoPannerNode(context);
    gain.connect(side).connect(out);
    const [create] = voices[id];
    const one = { voice: create({ context, noises, out: gain }), gain, side };
    speaking.set(id, one);
    return one;
  }

  return {
    listen(listener, now) {
      const heard = listenFrom(listener, now);
      const { currentTime } = context;
      for (const id of soundIds) {
        const { volume, side } = heard[id];
        if (volume < silence && !speaking.has(id)) continue;
        const one = speak(id);
        const [, loud] = voices[id];
        one.gain.gain.setTargetAtTime(volume < silence ? 0 : volume * loud, currentTime, 0.35);
        one.side.pan.setTargetAtTime(side, currentTime, 0.35);
        if (volume >= silence) one.voice.turn?.(currentTime, volume);
      }
    },
    once(moment, { volume, side }, strength) {
      if (volume < silence) return;
      const place = new StereoPannerNode(context, { pan: side });
      place.connect(out);
      moments[moment]({ context, noises, out: place }, Math.min(1, volume * strength * 1.4));
    },
    stop() {
      out.gain.setTargetAtTime(0, context.currentTime, 0.18);
      setTimeout(() => {
        void context.close();
      }, 900);
    },
  };
}
