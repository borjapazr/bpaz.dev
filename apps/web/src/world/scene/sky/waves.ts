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
  // A wave is asked once for each column and once for each row, and not for each of the sixteen thousand points: the
  // cosine of a sum comes from the two of them
  const [cosX, sinX] = [new Float64Array(side), new Float64Array(side)];
  for (const { east, south, start, lean } of waves) {
    const length = Math.hypot(east, south) || 1;
    const [toEast, toSouth] = [(lean * east) / length, (lean * south) / length];
    for (let column = 0; column < side; column++) {
      const turn = (column / side) * Math.PI * 2 * east;
      cosX[column] = Math.cos(turn);
      sinX[column] = Math.sin(turn);
    }
    for (let row = 0; row < side; row++) {
      const turn = (row / side) * Math.PI * 2 * south + start;
      const [cosZ, sinZ] = [Math.cos(turn), Math.sin(turn)];
      for (let column = 0; column < side; column++) {
        const slope = (cosX[column] ?? 0) * cosZ - (sinX[column] ?? 0) * sinZ;
        const at = (row * side + column) * 2;
        leans[at] = (leans[at] ?? 0) + slope * toEast;
        leans[at + 1] = (leans[at + 1] ?? 0) + slope * toSouth;
      }
    }
  }
  for (const lean of leans) steepest = Math.max(steepest, Math.abs(lean));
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
