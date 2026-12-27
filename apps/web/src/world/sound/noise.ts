const seconds = 5;

/** Two pictures of noise that everything else is carved from. They repeat, and nobody hears where. */
export interface Noises {
  /** As much of every pitch: rain, foam, steam. */
  readonly white: AudioBuffer;
  /** Deeper, as things sound when they are big: the sea, the wind. */
  readonly pink: AudioBuffer;
}

function bufferOf(context: BaseAudioContext, next: () => number): AudioBuffer {
  const length = Math.round(seconds * context.sampleRate);
  const overlap = Math.round(0.4 * context.sampleRate);
  const raw = Float32Array.from({ length: length + overlap }, next);
  const buffer = context.createBuffer(1, length, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let index = 0; index < length; index++) {
    // The end goes into the beginning little by little, or there would be a click at each turn
    const amount = Math.min(1, index / overlap);
    data[index] =
      (raw[index] ?? 0) * Math.sqrt(amount) +
      (index < overlap ? (raw[length + index] ?? 0) * Math.sqrt(1 - amount) : 0);
  }
  return buffer;
}

export function createNoises(context: BaseAudioContext): Noises {
  const white = bufferOf(context, () => Math.random() * 2 - 1);
  // Paul Kellet's filter: three slow walks added together
  let [a, b, c] = [0, 0, 0];
  const pink = bufferOf(context, () => {
    const value = Math.random() * 2 - 1;
    a = 0.99765 * a + value * 0.099046;
    b = 0.963 * b + value * 0.2965164;
    c = 0.57 * c + value * 1.0526913;
    return (a + b + c + value * 0.1848) * 0.16;
  });
  return { white, pink };
}
