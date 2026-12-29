import type { MomentId, ScoreId, SoundId } from '../domain/soundscape.ts';
import type { Voice } from './tools.ts';

/** Where they are. `list.json` says what has been recorded: nothing, until somebody does it. */
const shelf = '/sounds';
/** How long the end of a recording and its beginning sound at the same time, in seconds. */
const overlap = 1.4;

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
  value.files.every((file) => typeof file === 'string' && /^[\da-z.-]+\.mp3$/.test(file)) &&
  'gain' in value &&
  typeof value.gain === 'number';

const oneOf = ({ files }: Recording) => files[Math.floor(Math.random() * files.length)];

async function readList(): Promise<List> {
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
  /** A place that sounds without an end, or null if its file does not arrive. */
  loop(id: SoundId, out: AudioNode): Promise<Voice | null>;
  /** The music of a scene, or null if nobody has recorded it. */
  score(id: ScoreId): Promise<AudioBuffer | null>;
  /** Something is about to happen: what it sounds like comes now, and not when it is late. */
  prepare(id: MomentId | ScoreId): Promise<void>;
  /** Something that is heard once. False if it is not here yet: it will be for the next time. */
  play(id: MomentId, out: AudioNode, loud: number): boolean;
}

export async function openRecordings(context: AudioContext): Promise<Recordings> {
  const list = await readList();
  const coming = new Map<string, Promise<AudioBuffer | null>>();
  const here = new Map<string, AudioBuffer>();

  function bring(file: string): Promise<AudioBuffer | null> {
    const known = coming.get(file);
    if (known) return known;
    const next = (async () => {
      try {
        const response = await fetch(`${shelf}/${file}`);
        if (!response.ok) return null;
        const buffer = await context.decodeAudioData(await response.arrayBuffer());
        here.set(file, buffer);
        return buffer;
      } catch {
        return null;
      }
    })();
    coming.set(file, next);
    return next;
  }
  return {
    has: (id) => id in list,
    async loop(id, out) {
      const recording = list[id];
      const file = recording && oneOf(recording);
      const buffer = file ? await bring(file) : null;
      if (!recording || !buffer) return null;
      const fade = Math.min(overlap, buffer.duration / 4);
      let next = 0;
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
        next = ends - fade;
      };
      return {
        turn(now) {
          if (next === 0) start(now + 0.02, Math.random() * buffer.duration * 0.5);
          // After a silence it goes on from here, and does not run to catch up
          else if (next < now) start(now + 0.02, 0);
          else if (next < now + 0.6) start(next, 0);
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
    play(id, out, loud) {
      const recording = list[id];
      const file = recording && oneOf(recording);
      if (!recording || !file) return false;
      const buffer = here.get(file);
      if (!buffer) {
        void bring(file);
        return false;
      }
      const source = new AudioBufferSourceNode(context, { buffer });
      source.connect(new GainNode(context, { gain: recording.gain * loud })).connect(out);
      source.start();
      return true;
    },
  };
}
