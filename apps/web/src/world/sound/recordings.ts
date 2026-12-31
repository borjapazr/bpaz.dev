import {
  type MomentId,
  overlap,
  type ScoreId,
  scoreIds,
  type SoundId,
  soundIds,
} from '../domain/soundscape.ts';
import type { Voice } from './tools.ts';

/** Where they are. `list.json` says what has been recorded: nothing, until somebody does it. */
const shelf = '/sounds';

interface Recording {
  /** One file, or several ways of saying the same. */
  readonly files: readonly string[];
  /** How loud it is next to the voice that the browser makes. */
  readonly gain: number;
}
type List = Readonly<Partial<Record<SoundId | MomentId | ScoreId, Recording>>>;

const isRecording = (value: unknown): value is Recording =>
  typeof value === 'object' &&
  value !== null &&
  'files' in value &&
  Array.isArray(value.files) &&
  value.files.every((file) => typeof file === 'string' && /^[\da-z.-]+\.webm$/.test(file)) &&
  'gain' in value &&
  typeof value.gain === 'number';

const oneOf = ({ files }: Recording) => files[Math.floor(Math.random() * files.length)];

/**
 * They are Opus, that weighs half. An iPhone from before the spring of 2024 cannot open it, and it is not asked to
 * bring what it cannot use: there the map sounds with what the browser makes on the spot.
 */
const isUnderstood = (): boolean =>
  document.createElement('audio').canPlayType('audio/webm; codecs="opus"') !== '';

async function readList(): Promise<List> {
  if (!isUnderstood()) return {};
  try {
    const response = await fetch(`${shelf}/list.json`);
    if (!response.ok) return {};
    const list: unknown = await response.json();
    if (typeof list !== 'object' || list === null) return {};
    return Object.fromEntries(Object.entries(list).filter(([, value]) => isRecording(value)));
  } catch {
    // The map sounds without them too
    return {};
  }
}

export interface Recordings {
  has(id: SoundId | MomentId): boolean;
  /** Once it has been heard and is not going to be for a while: what is open takes thirty times what it weighs. */
  forget(id: SoundId | ScoreId): void;
  /** A place that sounds without an end, or null if its file does not arrive. */
  loop(id: SoundId, out: AudioNode): Promise<Voice | null>;
  /** The music of a scene, or null if nobody has recorded it. */
  score(id: ScoreId): Promise<AudioBuffer | null>;
  /** Something is about to happen: what it sounds like comes now, and not when it is late. */
  prepare(id: MomentId | ScoreId): Promise<void>;
  /** Something that is heard once. False if it does not come in time: it will be here for the next one. */
  play(id: MomentId, out: AudioNode, loud: number): Promise<boolean>;
  /** The files of what only sounds when something happens and, after them, the music of the scenes. */
  later(isWithMusic: boolean): readonly string[];
}

/** Later than this, in milliseconds, the kick would be heard when the ball is already far. */
const inTime = 120;
const tooLate = (): Promise<null> =>
  new Promise((resolve) => {
    setTimeout(resolve, inTime, null);
  });

/** They are asked for as soon as somebody is near enough to hear them. */
const places: ReadonlySet<string> = new Set(soundIds);
const music: ReadonlySet<string> = new Set(scoreIds);

export async function openRecordings(context: AudioContext): Promise<Recordings> {
  const list = await readList();
  /** The ones that are open, or on their way. */
  const open = new Map<string, Promise<AudioBuffer | null>>();

  async function read(file: string): Promise<AudioBuffer | null> {
    try {
      const response = await fetch(`${shelf}/${file}`);
      if (response.ok) return await context.decodeAudioData(await response.arrayBuffer());
    } catch {
      // The same as a file that is not there: something else sounds in its place
    }
    // It may have been a bad moment of the network. The next one who needs it asks for it again
    open.delete(file);
    return null;
  }
  function bring(file: string): Promise<AudioBuffer | null> {
    const next = open.get(file) ?? read(file);
    open.set(file, next);
    return next;
  }
  const filesOf = (isWanted: (id: string) => boolean) =>
    Object.entries(list).flatMap(([id, { files }]) =>
      isWanted(id) ? files.map((file) => `${shelf}/${file}`) : [],
    );
  return {
    has: (id) => id in list,
    forget(id) {
      for (const file of list[id]?.files ?? []) open.delete(file);
    },
    async loop(id, out) {
      const recording = list[id];
      const file = recording && oneOf(recording);
      const buffer = file ? await bring(file) : null;
      if (!recording || !buffer) return null;
      const fade = Math.min(overlap, buffer.duration / 4);
      let next = 0;
      const playing = new Set<AudioBufferSourceNode>();
      /** Each turn starts before the last one ends: no file is needed that joins its own end. */
      const start = (at: number, from: number) => {
        const source = new AudioBufferSourceNode(context, { buffer });
        const gain = new GainNode(context, { gain: 0 });
        const ends = at + buffer.duration - from;
        gain.gain.setValueAtTime(0, at);
        gain.gain.linearRampToValueAtTime(recording.gain, at + fade);
        gain.gain.setValueAtTime(recording.gain, ends - fade);
        gain.gain.linearRampToValueAtTime(0, ends);
        source.connect(gain).connect(out);
        source.start(at, from);
        playing.add(source);
        source.addEventListener('ended', () => {
          playing.delete(source);
        });
        next = ends - fade;
      };
      return {
        turn(now) {
          if (next === 0) start(now + 0.02, Math.random() * buffer.duration * 0.5);
          // After a silence it goes on from here, and does not run to catch up
          else if (next < now) start(now + 0.02, 0);
          else if (next < now + 0.6) start(next, 0);
        },
        stop() {
          for (const source of playing) source.stop();
        },
      };
    },
    async score(id) {
      const recording = list[id];
      const file = recording && oneOf(recording);
      return file ? bring(file) : null;
    },
    async prepare(id) {
      await Promise.all((list[id]?.files ?? []).map(bring));
    },
    async play(id, out, loud) {
      const recording = list[id];
      const file = recording && oneOf(recording);
      if (!recording || !file) return false;
      const buffer = await Promise.race([bring(file), tooLate()]);
      if (!buffer) return false;
      const source = new AudioBufferSourceNode(context, { buffer });
      source.connect(new GainNode(context, { gain: recording.gain * loud })).connect(out);
      source.start();
      return true;
    },
    later(isWithMusic) {
      return [
        ...filesOf((id) => !places.has(id) && !music.has(id)),
        ...(isWithMusic ? filesOf((id) => music.has(id)) : []),
      ];
    },
  };
}
