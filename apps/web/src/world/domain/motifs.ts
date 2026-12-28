import type { SecretId } from '@bpaz/contracts';

/** Who plays. They are made on the spot: `sound/create-motifs.ts` says what each one is made of. */
export type PlayerId =
  | 'celesta'
  | 'harp'
  | 'pizzicato'
  | 'strings'
  | 'horn'
  | 'clarinet'
  | 'whistle'
  | 'organ'
  | 'choir'
  | 'theremin'
  | 'synth'
  | 'chip'
  | 'timpani'
  | 'wood';

interface Part {
  readonly player: PlayerId;
  /**
   * One word for each step: `C4`, or several at once with `+`. A `-` holds what was sounding, a `.` is a silence.
   */
  readonly notes: string;
  readonly loud?: number;
}

export interface Motif {
  /** Seconds of each step. */
  readonly step: number;
  readonly parts: readonly Part[];
}

/** The ones that the camera follows have a whole piece of music, and the tractor too. */
export type ScoredSecret = 'bikes' | 'two-magpies' | 'galleon' | 'tractor';

/**
 * What sounds when somebody finds a secret: a few notes, different for each one, played by the same small band in the same
 * hall. So that it is known by ear that this is one of them, and which. All of them were written for this map.
 */
export const motifs: Readonly<Record<Exclude<SecretId, ScoredSecret>, Motif>> = {
  // Nine stones that fall one after another
  letters: {
    step: 0.13,
    parts: [
      { player: 'pizzicato', notes: 'D5 . B4 . A4 . F#4 . E4 . D4 . B3 . A3 . D3+A3 - - -' },
      { player: 'timpani', notes: '. . . . . . . . . . . . . . . . D2 - - -' },
      {
        player: 'celesta',
        notes: '. . . . . . . . . . . . . . . . . . D6+F#6+A6 - - - - -',
        loud: 0.7,
      },
    ],
  },
  // She jumps, and lands on her four paws
  copita: {
    step: 0.12,
    parts: [
      { player: 'whistle', notes: 'G5 - E5 G5 C6 - . A5 G5 - E5 G5 D6 - C6 - - - -' },
      { player: 'pizzicato', notes: 'C3 . G3 . C3 . G3 . C3 . G3 . B2 . C3+E3+G3 - - -' },
    ],
  },
  // Whoever knows him knows that something is going to happen
  mauro: {
    step: 0.15,
    parts: [
      { player: 'harp', notes: 'E4 G4 B4 E5 . D5 B4 . C5 B4 G4 A4 - - -' },
      { player: 'clarinet', notes: '. . . . . . . . . . . . E4+C5 - - - -', loud: 0.7 },
      { player: 'wood', notes: 'C5 . . C5 . . C5 . C5 . . . C5' },
    ],
  },
  // It weighs what it weighs, and it moves with a finger
  stone: {
    step: 0.26,
    parts: [
      { player: 'horn', notes: 'D3 - A3 - G3 - D4 - - - -' },
      { player: 'timpani', notes: 'D2 - - - G2 - - - D2 - - -' },
      { player: 'strings', notes: '. . . . . . D3+A3+F4 - - - - -', loud: 0.7 },
    ],
  },
  // Gold that has not seen the light for two thousand years
  torc: {
    step: 0.12,
    parts: [
      { player: 'celesta', notes: 'B4 D#5 F#5 B5 D#6 F#6 G#6 - . F#6 G#6 B6 - - - - - -' },
      {
        player: 'strings',
        notes: 'E3+B3 - - - - - - - G#3+D#4 - - - B3+F#4+D#5 - - - - - -',
        loud: 0.8,
      },
    ],
  },
  // It stands up, and each leg goes its own way
  granary: {
    step: 0.2,
    parts: [
      { player: 'horn', notes: 'C3 . G2 . C3 . G2 . D3 . Ab2 . G2 . C3 - -' },
      { player: 'clarinet', notes: '. E4 . G4 . F4 . Eb4 . D4 . F4 . B3 C4 - -', loud: 0.8 },
      { player: 'wood', notes: 'G4 . D4 . G4 . D4 . G4 . D4 . G4 . D4' },
    ],
  },
  // A hedge that wakes up in a bad mood
  dinoseto: {
    step: 0.17,
    parts: [
      { player: 'horn', notes: 'C3 - . Eb3 - . Gb3 - F3 - . C3 F2+C3 - - - -' },
      { player: 'timpani', notes: 'C2 . . C2 . . C2 . F2 . . C2 F2 - - -' },
      { player: 'pizzicato', notes: '. C5 . . Eb5 . . Gb5 . F5 . . . . . F6', loud: 0.7 },
    ],
  },
  // On one leg, on top of a post
  crane: {
    step: 0.24,
    parts: [
      { player: 'whistle', notes: 'E5 - A5 - B5 A5 E5 - D5 - E5 - - - -' },
      { player: 'harp', notes: 'A3 . E4 . A3 . D4 . G3 . A3+E4+B4 - - - -', loud: 0.8 },
    ],
  },
  // White suits, neon and three engines
  speedboat: {
    step: 0.115,
    parts: [
      {
        player: 'synth',
        notes: 'A3 E4 A4 C5 B4 G4 E4 G4 F3 C4 F4 A4 G4 E4 D4 E4 A3+E4+A4 - - - - -',
      },
      {
        player: 'synth',
        notes: 'A2 . A2 A2 . A2 . A2 F2 . F2 F2 . G2 . G2 A2 - - - - -',
        loud: 0.9,
      },
      { player: 'timpani', notes: 'A2 . . . D2 . . . A2 . . . D2 . D2 D2 A2 - - -' },
    ],
  },
  // It does not fit in the ría
  whale: {
    step: 0.36,
    parts: [
      { player: 'theremin', notes: 'D3 - - F3 - C4 - - A3 - - - -', loud: 0.8 },
      { player: 'strings', notes: 'D2+A2 - - - - F2+C3 - - D3+A3 - - - -' },
      { player: 'celesta', notes: '. . . D6 . A5 . . F6 . E6 - -', loud: 0.5 },
    ],
  },
  // Five jumps
  dolphins: {
    step: 0.11,
    parts: [
      {
        player: 'harp',
        notes: 'G4 B4 D5 . A4 C5 E5 . B4 D5 F#5 . C5 E5 G5 . D5 F#5 A5 . G5+B5+D6 - - - -',
      },
      {
        player: 'whistle',
        notes: '. . D6 - . . E6 - . . F#6 - . . G6 - . . A6 - B6 - - - -',
        loud: 0.7,
      },
    ],
  },
  // First the water boils
  octopus: {
    step: 0.2,
    parts: [
      { player: 'strings', notes: 'B2 C#3 D3 F#3 . E3 D3 C#3 B2+F#3+D4 - - - -' },
      { player: 'horn', notes: '. . . . . . . . B2 - A#2 - B2 - -' },
      { player: 'timpani', notes: 'B2 . B2 . B2 B2 B2 B2 B2 - - - F#2 - -' },
    ],
  },
  // Captain Nemo had an organ on board
  nautilus: {
    step: 0.24,
    parts: [
      { player: 'organ', notes: 'A2+E3+C4 - E4 D4 C4 - G#2+E3+B3 - A2+A3+C4+E4 - - - - -' },
      { player: 'celesta', notes: '. . . . . . . . . A5 . E6 - -', loud: 0.5 },
    ],
  },
  // Somebody wrote it for whoever finds it
  bottle: {
    step: 0.2,
    parts: [
      { player: 'harp', notes: 'E4 B4 E5 G5 - F#5 D5 - E5 B4 G4 - C4+E4+B4 - - - -' },
      { player: 'strings', notes: '. . . . C4+G4 - - - A3+E4 - - - C3+G3+E4 - - - -', loud: 0.6 },
    ],
  },
  // Two brothers, two lights and a meadow at night
  swords: {
    step: 0.21,
    parts: [
      { player: 'choir', notes: 'C4+G4 - - Eb4+Bb4 - - D4+A4 - - C4+Eb4+G4 - - - -' },
      { player: 'horn', notes: 'G3 C4 . Eb4 G4 - F4 . D4 C4 - - - -' },
      { player: 'timpani', notes: 'C2 . . C2 . . G2 . G2 C2 - - -' },
    ],
  },
  // They have not come for you
  saucer: {
    step: 0.25,
    parts: [
      { player: 'theremin', notes: 'E4 - G#4 - D5 - C5 A#4 F#5 - - - -' },
      { player: 'celesta', notes: 'E5 A#5 . E5 A#5 . F#5 C6 . F#5 C6 . D7', loud: 0.45 },
      { player: 'pizzicato', notes: 'E3 . . A#2 . . E3 . . A#2 - -', loud: 0.8 },
    ],
  },
  // It goes by once
  moon: {
    step: 0.2,
    parts: [
      { player: 'celesta', notes: 'G4 E5 D5 B4 - G4 E5 F#5 - - A5 G5 - - - -' },
      {
        player: 'strings',
        notes: 'C3+G3+E4 - - - - A2+E3+C4 - - - - D3+A3+F#4 G2+D3+B3 - - - -',
        loud: 0.7,
      },
    ],
  },
  // Seven of them. Count the bells
  lights: {
    step: 0.28,
    parts: [
      { player: 'celesta', notes: 'F#5 . C#6 . A5 . E6 . B5 . G#5 . F#6 - - -', loud: 0.8 },
      {
        player: 'choir',
        notes: 'F#3+C#4 - - - D3+A3 - - - E3+B3 - - - F#3+C#4+A4 - - - -',
        loud: 0.8,
      },
    ],
  },
  // Do not take your eyes off it
  trasno: {
    step: 0.13,
    parts: [
      { player: 'pizzicato', notes: 'A3 Bb3 A3 E3 . A3 C4 B3 E3 . . A2 . . A5+Bb5' },
      { player: 'clarinet', notes: '. . . . . . . . . . . . E4 F4 E4 D#4 E4 -', loud: 0.7 },
      { player: 'wood', notes: 'A4 . . A4 . . A4 . . . A4 A4 A4' },
    ],
  },
  // As it sounded then
  konami: {
    step: 0.075,
    parts: [
      { player: 'chip', notes: 'C5 G5 E5 C6 G5 E6 C6 G6 . E6 F6 F#6 G6 - - - C7 - - -' },
      { player: 'chip', notes: 'C3 - C3 - G2 - G2 - . C3 - - G2 - - - C3 - - -', loud: 0.8 },
    ],
  },
};

const semitones: Readonly<Record<string, number>> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

/** The pitch of a name, in hertz: `A4` is 440. */
export function pitchOf(name: string): number {
  const [, letter = '', accident = '', octave = ''] = /^([A-G])([#b]?)([1-7])$/.exec(name) ?? [];
  const base = semitones[letter];
  if (base === undefined) throw new Error(`There is no note called ${name}`);
  const key = base + (accident === '#' ? 1 : accident === 'b' ? -1 : 0) + (Number(octave) + 1) * 12;
  return 440 * 2 ** ((key - 69) / 12);
}

export interface Note {
  readonly player: PlayerId;
  readonly pitches: readonly number[];
  /** Both in seconds, from the beginning. */
  readonly at: number;
  readonly lasts: number;
  readonly loud: number;
}

/** All that is played, in order. */
export function notesOf({ step, parts }: Motif): Note[] {
  return parts
    .flatMap(({ player, notes, loud = 1 }) => {
      const words = notes.split(' ');
      return words.flatMap((word, index) => {
        if (word === '.' || word === '-') return [];
        const rest = words.slice(index + 1);
        const until = rest.findIndex((next) => next !== '-');
        const held = until < 0 ? rest.length : until;
        return [
          {
            player,
            pitches: word.split('+').map(pitchOf),
            at: index * step,
            lasts: (held + 1) * step,
            loud,
          },
        ];
      });
    })
    .toSorted((one, other) => one.at - other.at);
}

/** Until the last note is let go. The hall goes on for a while. */
export const lengthOf = (motif: Motif): number =>
  Math.max(...notesOf(motif).map(({ at, lasts }) => at + lasts));
