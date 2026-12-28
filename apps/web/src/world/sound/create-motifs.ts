import type { SecretId } from '@bpaz/contracts';

import {
  lengthOf,
  type Motif,
  motifs,
  type Note,
  notesOf,
  type PlayerId,
} from '../domain/motifs.ts';

/** What a player is made of. They are not recordings: a few numbers that are carved into a note. */
interface Player {
  /** How much there is of each harmonic, from the first one. It is what tells a harp from a horn. */
  readonly harmonics: readonly number[];
  /** Seconds until it is all there. */
  readonly attack: number;
  /** Plucked or struck: seconds that it takes to go. Without it, it goes on while it is held. */
  readonly dies?: number;
  /** Seconds that it takes to be quiet once it is let go. */
  readonly release: number;
  /** What is above this is taken away, in hertz: as it begins, and as it goes on. */
  readonly bright?: readonly [first: number, then: number];
  /** Two that are not quite in tune sound like many. In cents. */
  readonly twin?: number;
  /** How much it trembles, in cents. */
  readonly vibrato?: number;
  /** It slides from one note to the next. */
  readonly slides?: boolean;
  /** It falls as it sounds, as a drum does: down to this part of itself. */
  readonly falls?: number;
  readonly loud: number;
}

const saw = Array.from({ length: 18 }, (_, index) => 1 / (index + 1));
const odd = Array.from({ length: 15 }, (_, index) => (index % 2 === 0 ? 1 / (index + 1) : 0));

const players: Readonly<Record<PlayerId, Player>> = {
  celesta: {
    harmonics: [1, 0.05, 0.02, 0.28, 0, 0.05, 0, 0.06],
    attack: 0.003,
    dies: 0.75,
    release: 0.5,
    loud: 0.32,
  },
  harp: {
    harmonics: [1, 0.55, 0.3, 0.16, 0.1, 0.05, 0.03],
    attack: 0.004,
    dies: 0.62,
    release: 0.35,
    bright: [4200, 900],
    loud: 0.36,
  },
  pizzicato: {
    harmonics: [1, 0.6, 0.34, 0.2, 0.12, 0.08],
    attack: 0.003,
    dies: 0.13,
    release: 0.12,
    bright: [3000, 600],
    loud: 0.5,
  },
  strings: {
    harmonics: saw,
    attack: 0.16,
    release: 0.42,
    bright: [900, 2100],
    twin: 7,
    vibrato: 5,
    loud: 0.09,
  },
  horn: {
    harmonics: saw,
    attack: 0.05,
    release: 0.2,
    bright: [420, 1250],
    twin: 4,
    vibrato: 3,
    loud: 0.12,
  },
  clarinet: {
    harmonics: odd,
    attack: 0.03,
    release: 0.09,
    bright: [1500, 1900],
    vibrato: 4,
    loud: 0.18,
  },
  whistle: { harmonics: [1, 0.16, 0.05], attack: 0.03, release: 0.1, vibrato: 9, loud: 0.2 },
  organ: {
    harmonics: [1, 0.7, 0.5, 0.55, 0, 0.35, 0, 0.3],
    attack: 0.02,
    release: 0.14,
    twin: 3,
    loud: 0.2,
  },
  choir: {
    harmonics: saw,
    attack: 0.2,
    release: 0.5,
    bright: [650, 1050],
    twin: 11,
    vibrato: 7,
    loud: 0.11,
  },
  theremin: {
    harmonics: [1, 0.12, 0.05, 0.02],
    attack: 0.08,
    release: 0.3,
    vibrato: 32,
    slides: true,
    loud: 0.27,
  },
  synth: {
    harmonics: saw,
    attack: 0.004,
    dies: 0.3,
    release: 0.14,
    bright: [3400, 520],
    twin: 9,
    loud: 0.085,
  },
  chip: { harmonics: odd, attack: 0.002, release: 0.02, loud: 0.2 },
  timpani: {
    harmonics: [1, 0.35, 0.12],
    attack: 0.003,
    dies: 0.34,
    release: 0.3,
    falls: 0.82,
    loud: 0.36,
  },
  wood: { harmonics: [1, 0, 0.4, 0, 0.2], attack: 0.001, dies: 0.035, release: 0.04, loud: 0.22 },
};

/** How much of what is played comes back from the walls. */
const fromTheHall = 0.34;

/** A big wooden room, made of noise that goes away: seconds that it takes. */
function hallOf(context: BaseAudioContext): AudioBuffer {
  const seconds = 2.3;
  const length = Math.round(seconds * context.sampleRate);
  const hall = new AudioBuffer({ length, numberOfChannels: 2, sampleRate: context.sampleRate });
  for (let ear = 0; ear < 2; ear++) {
    const wall = hall.getChannelData(ear);
    let last = 0;
    for (let index = 0; index < length; index++) {
      const gone = index / length;
      // The walls keep the high notes for themselves, and more and more as it goes
      last += (Math.random() * 2 - 1 - last) * (0.75 - gone * 0.55);
      wall[index] = last * (1 - gone) ** 3.2;
    }
  }
  return hall;
}

export interface Motifs {
  /** Plays the one of this secret, if it has one of its own. Returns the seconds that it takes, or 0. */
  play(secret: SecretId): number;
}

/** The small band that plays when somebody finds a secret. Nobody comes until the first one is found. */
export function createMotifs(context: BaseAudioContext, out: AudioNode): Motifs {
  const waves = new Map<PlayerId, PeriodicWave>();
  let band: GainNode | null = null;

  function waveOf(player: PlayerId): PeriodicWave {
    const known = waves.get(player);
    if (known) return known;
    const { harmonics } = players[player];
    const wave = context.createPeriodicWave(
      new Float32Array(harmonics.length + 1),
      Float32Array.from([0, ...harmonics]),
    );
    waves.set(player, wave);
    return wave;
  }

  function openHall(): GainNode {
    const here = new GainNode(context);
    const echo = new GainNode(context, { gain: fromTheHall });
    here.connect(out);
    here
      .connect(new ConvolverNode(context, { buffer: hallOf(context) }))
      .connect(echo)
      .connect(out);
    return here;
  }

  function sing(note: Note, pitch: number, from: number, start: number, hall: AudioNode): void {
    const player = players[note.player];
    const { attack, dies, release, bright, twin, vibrato, falls, slides } = player;
    const at = start + note.at;
    const until = at + note.lasts;
    const ends = until + release * 5;
    const loud = (player.loud * note.loud) / Math.sqrt(note.pitches.length);

    const breath = new GainNode(context, { gain: 0 });
    breath.gain.setValueAtTime(0, at);
    breath.gain.linearRampToValueAtTime(loud, at + attack);
    // What is plucked goes away by itself, and what is blown waits to be let go
    if (dies !== undefined) breath.gain.setTargetAtTime(0, at + attack, dies);
    breath.gain.setTargetAtTime(0, Math.max(until, at + attack), release);

    let way: AudioNode = breath;
    if (bright) {
      const [first, then] = bright;
      const mouth = new BiquadFilterNode(context, { type: 'lowpass', frequency: first, Q: 0.6 });
      mouth.frequency.setValueAtTime(first, at);
      mouth.frequency.setTargetAtTime(then, at + attack, dies ?? 0.12);
      mouth.connect(breath);
      way = mouth;
    }
    for (const detune of twin === undefined ? [0] : [-twin, twin]) {
      const string = new OscillatorNode(context, { frequency: pitch, detune });
      string.setPeriodicWave(waveOf(note.player));
      if (falls !== undefined) {
        string.frequency.setValueAtTime(pitch, at);
        string.frequency.exponentialRampToValueAtTime(pitch * falls, at + 0.18);
      }
      if (slides) {
        string.frequency.setValueAtTime(from, at);
        string.frequency.setTargetAtTime(pitch, at, 0.07);
      }
      if (vibrato !== undefined) {
        const hand = new OscillatorNode(context, { frequency: 5.4 });
        const width = new GainNode(context, { gain: 0 });
        // Nobody trembles from the first instant
        width.gain.setValueAtTime(0, at);
        width.gain.linearRampToValueAtTime(vibrato, at + 0.35);
        hand.connect(width).connect(string.detune);
        hand.start(at);
        hand.stop(ends);
      }
      string.connect(way);
      string.start(at);
      string.stop(ends);
    }
    breath.connect(hall);
  }

  function perform(motif: Motif): void {
    band ??= openHall();
    const start = context.currentTime + 0.05;
    /** Where whoever slides comes from. */
    const last = new Map<PlayerId, number>();
    for (const note of notesOf(motif)) {
      for (const pitch of note.pitches) {
        sing(note, pitch, last.get(note.player) ?? pitch, start, band);
        last.set(note.player, pitch);
      }
    }
  }

  return {
    play(secret) {
      const known: Partial<Readonly<Record<SecretId, Motif>>> = motifs;
      const motif = known[secret];
      if (!motif) return 0;
      perform(motif);
      return lengthOf(motif);
    },
  };
}
