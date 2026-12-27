import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  RGFormat,
} from 'three';

const size = 256;
/** The picture repeats every so many units: what is read with `noiseScale` below. */
const period = 32;

const soften = (t: number) => t * t * (3 - 2 * t);

/** Random values that repeat, from 0 to 1. */
function createLattice(cells: number, seed: number): (x: number, y: number) => number {
  let value = seed;
  const values = Float32Array.from({ length: cells * cells }, () => {
    value = (value * 16_807) % 2_147_483_647;
    return value / 2_147_483_647;
  });
  const at = (x: number, y: number) => values[(y % cells) * cells + (x % cells)] ?? 0;
  return (x, y) => {
    const [i, j] = [Math.floor(x), Math.floor(y)];
    const [u, v] = [soften(x - i), soften(y - j)];
    const top = at(i, j) * (1 - u) + at(i + 1, j) * u;
    const bottom = at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u;
    return top * (1 - v) + bottom * v;
  };
}

/** Red: clouds, made of ever smaller noise. Green: a single noise, for what is round. */
function createNoise(): DataTexture {
  const octaves = [32, 64, 128].map((cells, index) => ({
    read: createLattice(cells, 7 + index * 31),
    cells,
    weight: [0.56, 0.29, 0.15][index] ?? 0,
  }));
  const single = createLattice(period, 911);
  const data = new Uint8Array(size * size * 2);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let clouds = 0;
      for (const { read, cells, weight } of octaves) {
        clouds += read((x / size) * cells, (y / size) * cells) * weight;
      }
      data[(y * size + x) * 2] = clouds * 255;
      data[(y * size + x) * 2 + 1] = single((x / size) * period, (y / size) * period) * 255;
    }
  }
  const noise = new DataTexture(data, size, size, RGFormat);
  noise.wrapS = RepeatWrapping;
  noise.wrapT = RepeatWrapping;
  noise.magFilter = LinearFilter;
  noise.minFilter = LinearMipmapLinearFilter;
  noise.generateMipmaps = true;
  noise.needsUpdate = true;
  return noise;
}

export const noise = { value: createNoise() };

/** For any shader that declares `uniform sampler2D noise`. Units are metres of the model. */
export const readNoise = `uniform sampler2D noise;
  float round_(vec2 p) { return texture2D(noise, p * ${(1 / period).toFixed(5)}).g; }
  // Always from the largest picture: where a turn ends and starts again there would be a line
  float cloudAt(vec2 p) { return textureLod(noise, p * ${(1 / period).toFixed(5)}, 0.0).r; }
  // Two layers that slide over each other, so that clouds change shape while they go
  float clouds(vec2 p, float t) {
    float one = texture2D(noise, p * ${(1 / period).toFixed(5)} + t * vec2(0.0109, 0.0069)).r;
    float other = texture2D(noise, p.yx * 0.0417 + vec2(0.37, 0.11) - t * vec2(0.0083, 0.0117)).r;
    return clamp((one + other - 1.0) * 1.05 + 0.5, 0.0, 1.0);
  }`;
