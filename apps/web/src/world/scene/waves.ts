import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  RGFormat,
  UnsignedByteType,
} from 'three';

const side = 128;
const shortest = 2;
const longest = 15;
const count = 36;

/** The same numbers every time, so the sea is the same for everybody. */
function* numbersFrom(seed: number): Generator<number, never> {
  let state = seed;
  for (;;) {
    state = (state * 16_807) % 2_147_483_647;
    yield state / 2_147_483_647;
  }
}

/**
 * How much the water leans at each point, in a square that repeats without a seam. A few waves added
 * in the shader drew a grid when seen from high up; dozens of them, added once here, do not.
 */
export function createWaves(): DataTexture {
  const random = numbersFrom(7);
  const next = () => random.next().value;
  const waves = Array.from({ length: count }, () => {
    const turns = shortest + (longest - shortest) * next() ** 1.6;
    // They come from the ocean more than from anywhere else
    const way = 0.7 + (next() - 0.5) * 2.6;
    // Only whole turns fit in a square that repeats
    const east = Math.round(turns * Math.cos(way));
    const south = Math.round(turns * Math.sin(way));
    return {
      east,
      south,
      start: next() * Math.PI * 2,
      lean: 1 / Math.hypot(east, south, 1) ** 0.6,
    };
  });
  const leans = new Float32Array(side * side * 2);
  let steepest = 0;
  for (let index = 0; index < side * side; index++) {
    const x = ((index % side) / side) * Math.PI * 2;
    const z = (Math.floor(index / side) / side) * Math.PI * 2;
    for (const { east, south, start, lean } of waves) {
      const slope = Math.cos(x * east + z * south + start) * lean;
      const length = Math.hypot(east, south) || 1;
      leans[index * 2] = (leans[index * 2] ?? 0) + (slope * east) / length;
      leans[index * 2 + 1] = (leans[index * 2 + 1] ?? 0) + (slope * south) / length;
    }
    steepest = Math.max(
      steepest,
      Math.abs(leans[index * 2] ?? 0),
      Math.abs(leans[index * 2 + 1] ?? 0),
    );
  }
  const bytes = Uint8Array.from(leans, (lean) => Math.round(127.5 + (127.5 * lean) / steepest));
  const texture = new DataTexture(bytes, side, side, RGFormat, UnsignedByteType);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  return texture;
}
