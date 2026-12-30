import type { Noises } from './noise.ts';

export interface Studio {
  readonly context: BaseAudioContext;
  readonly noises: Noises;
  /** Where a voice leaves what it says. */
  readonly out: AudioNode;
}

/** A voice of the map. Some never stop, and others speak now and then: those have a `turn`. */
export interface Voice {
  /** Called several times a second while it can be heard, with how loud it is. */
  turn?(now: number, volume: number): void;
  /** Only the ones that have something to give back: what is made on the spot takes nothing. */
  stop?(): void;
}

export type CreateVoice = (studio: Studio) => Voice;

export const between = (low: number, high: number) => low + Math.random() * (high - low);

/** One node after another, up to the last one. Returns the first, to feed it. */
export function chain(first: AudioNode, ...rest: readonly AudioNode[]): AudioNode {
  let last = first;
  for (const next of rest) {
    last.connect(next);
    last = next;
  }
  return first;
}

export function gainOf({ context }: Studio, value: number): GainNode {
  return new GainNode(context, { gain: value });
}

export function filterOf(
  { context }: Studio,
  type: BiquadFilterType,
  frequency: number,
  sharpness = 0.7,
): BiquadFilterNode {
  return new BiquadFilterNode(context, { type, frequency, Q: sharpness });
}

/** Noise that never ends. */
export function noiseOf({ context, noises }: Studio, name: keyof Noises): AudioBufferSourceNode {
  const source = new AudioBufferSourceNode(context, { buffer: noises[name], loop: true });
  source.start(0, Math.random() * noises[name].duration);
  return source;
}

/** A piece of noise, for a splash or a crackle. */
export function burst(
  { context, noises }: Studio,
  name: keyof Noises,
  { at, lasts }: { readonly at: number; readonly lasts: number },
): AudioBufferSourceNode {
  const source = new AudioBufferSourceNode(context, { buffer: noises[name], loop: true });
  source.start(at, Math.random() * noises[name].duration);
  source.stop(at + lasts);
  return source;
}

/** Up and down: how the volume of something goes from its beginning to its end. */
export function shape(
  gain: AudioParam,
  at: number,
  points: readonly (readonly [after: number, value: number])[],
): void {
  gain.setValueAtTime(0.0001, at);
  for (const [after, value] of points) {
    gain.exponentialRampToValueAtTime(Math.max(0.0001, value), at + after);
  }
}
