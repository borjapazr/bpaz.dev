/**
 * Draws how the lamps, the windows and the signs light what they have around at night, seen from
 * above. One picture for the whole map: on the left the light, and on the right up to what height.
 *
 * Usage: pnpm --filter @bpaz/world-tools light-streets <folder of pieces> <output.avif>
 */
import path from 'node:path';

import { groundArea } from '@bpaz/map-data';
import { type Material, NodeIO, type Primitive } from '@gltf-transform/core';
import { ALL_EXTENSIONS, type InstancedMesh } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';

import { isFar } from './far.ts';

const [pieces, output] = process.argv.slice(2);
if (!pieces || !output) throw new Error('Usage: light-streets <folder of pieces> <output.avif>');

/** What stands on the ground and shines. What moves, or is only there some days, is not here. */
const lit = [
  'antenna',
  'arteixo',
  'coruna',
  'details',
  'fiesta',
  'lighthouse',
  'lp45',
  'nature',
  'ordes',
  'santiago',
  'stones',
  'village',
  'vigo',
  'ways',
];

type Three = [number, number, number];
/** Something for each axis, or for each colour. */
const three = (read: (part: 0 | 1 | 2) => number): Three => [read(0), read(1), read(2)];

interface Lamp {
  readonly at: Three;
  readonly colour: Three;
  /** A lantern is 1. */
  readonly power: number;
  /** Where the wall of a window or of a sign looks. It lights the street, and not its own wall. */
  readonly faces?: readonly [east: number, south: number];
}

/** What no texture says: the floodlights of the band, the lamp of the woman of the grelos and the rack of the hórreo. */
const byHand: readonly Lamp[] = [
  { at: [77.4, 9.6, -30.6], colour: [1, 0.24, 0.72], power: 5 },
  { at: [80.2, 9.6, -30.4], colour: [1, 0.82, 0.55], power: 6 },
  { at: [83, 9.6, -30.1], colour: [0.25, 0.62, 1], power: 5 },
  { at: [80, 9.6, -27], colour: [1, 0.7, 0.42], power: 4 },
  { at: [17.9, 6.6, 2.4], colour: [1, 0.72, 0.4], power: 1.3 },
  { at: [66.2, 5.3, -13], colour: [0.42, 1, 0.72], power: 0.5 },
];

/** Metres of the map in each point of the picture. The light is soft: it does not need more. */
const cell = 0.3125;
const { west, east, north, south } = groundArea;
const [columns, rows] = [Math.round((east - west) / cell), Math.round((south - north) / cell)];
/** The highest that the picture can say. */
const tallest = 32;
/** How far a lamp is seen on the ground. */
const reach = 9;
/** A window gives this much light for each square metre, next to a lantern. */
const ofWindows = 0.2;

await MeshoptDecoder.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const read = async (name: string) => io.read(path.join(pieces, `${name}.glb`));

const placeOf = (point: readonly number[], matrix: readonly number[]): Three => {
  const [x = 0, y = 0, z = 0] = point;
  const part = (row: number) =>
    (matrix[row] ?? 0) * x +
    (matrix[4 + row] ?? 0) * y +
    (matrix[8 + row] ?? 0) * z +
    (matrix[12 + row] ?? 0);
  return three(part);
};
const times = (a: readonly number[], b: readonly number[]): number[] =>
  Array.from({ length: 16 }, (_, index) => {
    const [row, column] = [index % 4, Math.floor(index / 4)];
    return [0, 1, 2, 3].reduce(
      (sum, k) => sum + (a[k * 4 + row] ?? 0) * (b[column * 4 + k] ?? 0),
      0,
    );
  });

/** Where each copy of a mesh is. The ones that are not copied are once. */
function matricesOf(node: { getWorldMatrix(): readonly number[] }, copies: InstancedMesh | null) {
  const own = node.getWorldMatrix();
  const move = copies?.getAttribute('TRANSLATION');
  if (!copies || !move) return [own];
  const [turn, size] = [copies.getAttribute('ROTATION'), copies.getAttribute('SCALE')];
  return Array.from({ length: move.getCount() }, (_, copy) => {
    const [x = 0, y = 0, z = 0] = move.getElement(copy, []);
    const [a = 0, b = 0, c = 0, d = 1] = turn?.getElement(copy, []) ?? [];
    const [i = 1, j = 1, k = 1] = size?.getElement(copy, []) ?? [];
    return times(own, [
      (1 - 2 * (b * b + c * c)) * i,
      2 * (a * b + c * d) * i,
      2 * (a * c - b * d) * i,
      0,
      2 * (a * b - c * d) * j,
      (1 - 2 * (a * a + c * c)) * j,
      2 * (b * c + a * d) * j,
      0,
      2 * (a * c + b * d) * k,
      2 * (b * c - a * d) * k,
      (1 - 2 * (a * a + b * b)) * k,
      0,
      x,
      y,
      z,
      1,
    ]);
  });
}

/** Pictures repeat: a mark of 1.2 is the same as one of 0.2. */
const pixelAt = (mark: number, size: number) =>
  Math.min(size - 1, Math.floor((mark - Math.floor(mark)) * size));

/** The colour with which a material shines at each of its points. */
async function glowOf(material: Material): Promise<((u: number, v: number) => Three) | null> {
  const picture = material.getEmissiveTexture()?.getImage();
  if (!picture) {
    // No picture: all of it shines the same, or not at all
    const [red, green, blue] = material.getEmissiveFactor();
    return Math.max(red, green, blue) > 0 ? () => [red, green, blue] : null;
  }
  const { data, info } = await sharp(picture)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return (u, v) => {
    const at = (pixelAt(v, info.height) * info.width + pixelAt(u, info.width)) * 3;
    return three((part) => (data[at + part] ?? 0) / 255);
  };
}

/** A wall is two big triangles with many windows: each one is read in several spots. */
const spots: readonly (readonly [number, number])[] = [
  [1 / 3, 1 / 3],
  [0.6, 0.2],
  [0.2, 0.6],
  [0.2, 0.2],
  [0.45, 0.45],
  [0.05, 0.5],
  [0.5, 0.05],
];
const zero: Three = [0, 0, 0];

interface Shining {
  readonly corners: readonly [Three, Three, Three];
  readonly colour: Three;
  /** One of its points, the same for all the triangles that touch there. */
  readonly name: number;
}

/** The triangles that shine, and which of them hold together. */
function shiningOf(
  primitive: Primitive,
  matrix: readonly number[],
  glow: (u: number, v: number) => Three,
): readonly (readonly Shining[])[] {
  const [position, order] = [primitive.getAttribute('POSITION'), primitive.getIndices()];
  const marks = primitive.getAttribute('TEXCOORD_0');
  if (!position || !order) return [];
  const heads = new Map<number, number>();
  const headOf = (point: number): number => {
    let at = point;
    while ((heads.get(at) ?? at) !== at) at = heads.get(at) ?? at;
    return at;
  };
  const known = new Map<string, number>();
  const nameOf = (point: number) => {
    const place = position
      .getElement(point, [0, 0, 0])
      .map((value) => value.toFixed(4))
      .join();
    const name = known.get(place) ?? point;
    known.set(place, name);
    return name;
  };

  const found: Shining[] = [];
  for (let corner = 0; corner + 2 < order.getCount(); corner += 3) {
    const points = three((step) => order.getScalar(corner + step));
    const [one, two, last] = points.map((point) => marks?.getElement(point, [0, 0]));
    const seen = spots.map(([a, b]) => {
      const mark = (axis: 0 | 1) =>
        (one?.[axis] ?? 0) * (1 - a - b) + (two?.[axis] ?? 0) * a + (last?.[axis] ?? 0) * b;
      return glow(mark(0), mark(1));
    });
    const colour = three((part) => seen.reduce((sum, spot) => sum + spot[part], 0) / seen.length);
    if (Math.max(...colour) < 0.06) continue;
    const [name, ...others] = [nameOf(points[0]), nameOf(points[1]), nameOf(points[2])] as const;
    for (const other of others) heads.set(headOf(other), headOf(name));
    const placeAt = (point: number) => placeOf(position.getElement(point, []), matrix);
    found.push({
      corners: [placeAt(points[0]), placeAt(points[1]), placeAt(points[2])],
      colour,
      name,
    });
  }
  return [...Map.groupBy(found, ({ name }) => headOf(name)).values()];
}

/** The neon of LP45 is painted pink in its file, and the website turns it gold: `scene/life/lp45.ts`. */
const golden = (lamp: Lamp): Lamp => {
  const [red, green, blue] = lamp.colour;
  const isPink = Math.min(red, blue) - green > 0.2;
  return isPink ? { ...lamp, colour: [red, red * 0.62, red * 0.16] } : lamp;
};

const minus = (a: Three, b: Three) => three((axis) => a[axis] - b[axis]);

/**
 * The lights of something that shines. Small round things are lanterns, and give much more than their
 * size says. The rest are windows and signs, and each piece of them gives by its size.
 */
function lampsOf(triangles: readonly Shining[]): readonly Lamp[] {
  const points = triangles.flatMap(({ corners }) => corners);
  const low = three((axis) => Math.min(...points.map((point) => point[axis])));
  const high = three((axis) => Math.max(...points.map((point) => point[axis])));
  const size = minus(high, low);
  const widest = Math.max(...size);
  if (widest < 0.75 && Math.min(...size) > widest * 0.45) {
    const at = three((axis) => (low[axis] + high[axis]) / 2);
    // By its surface: a globe of a square is not a street lamp, nor a bulb of a string a globe
    return [
      { at, colour: triangles[0]?.colour ?? zero, power: Math.min(1.2, (widest / 0.26) ** 2) },
    ];
  }
  return triangles.flatMap(({ corners: [a, b, c], colour }): Lamp[] => {
    const [p, q] = [minus(b, a), minus(c, a)];
    const across: Three = [
      p[1] * q[2] - p[2] * q[1],
      p[2] * q[0] - p[0] * q[2],
      p[0] * q[1] - p[1] * q[0],
    ];
    const area = Math.hypot(...across) / 2;
    // Some triangles are only a line, and a line looks nowhere
    if (area < 1e-6) return [];
    const flat = Math.hypot(across[0], across[2]);
    const lamp = {
      at: three((axis) => (a[axis] + b[axis] + c[axis]) / 3),
      colour,
      power: area * ofWindows,
    };
    // What lies flat, such as a dance floor, lights all around
    return flat < area
      ? [lamp]
      : [{ ...lamp, power: lamp.power * 1.8, faces: [across[0] / flat, across[2] / flat] }];
  });
}

const lamps: Lamp[] = [...byHand];
for (const name of lit) {
  // eslint-disable-next-line no-await-in-loop
  const document = await read(name);
  for (const node of document.getRoot().listNodes()) {
    const copies = node.getExtension<InstancedMesh>('EXT_mesh_gpu_instancing');
    for (const primitive of node.getMesh()?.listPrimitives() ?? []) {
      if (isFar(primitive)) continue;
      const material = primitive.getMaterial();
      // eslint-disable-next-line no-await-in-loop
      const glow = material && (await glowOf(material));
      if (!glow) continue;
      for (const matrix of matricesOf(node, copies)) {
        for (const triangles of shiningOf(primitive, matrix, glow))
          lamps.push(...lampsOf(triangles).map((lamp) => (name === 'lp45' ? golden(lamp) : lamp)));
      }
    }
  }
}

/** How high the ground is, to know how high each lamp hangs over it. */
const ground = new Float32Array(columns * rows);
for (const node of (await read('ground')).getRoot().listNodes()) {
  for (const primitive of node.getMesh()?.listPrimitives() ?? []) {
    const position = primitive.getAttribute('POSITION');
    for (let vertex = 0; vertex < (position?.getCount() ?? 0); vertex++) {
      const [x, y, z] = placeOf(position?.getElement(vertex, []) ?? [], node.getWorldMatrix());
      const [i, j] = [Math.round((x - west) / cell), Math.round((z - north) / cell)];
      for (let near = -3; near <= 3; near++) {
        for (let along = -3; along <= 3; along++) {
          const at = (j + near) * columns + i + along;
          if (at >= 0 && at < ground.length) ground[at] = Math.max(ground[at] ?? 0, y);
        }
      }
    }
  }
}

const light = new Float32Array(columns * rows * 3);
const tops = new Float32Array(columns * rows * 2);
const steps = Math.ceil(reach / cell);
/** What a lamp gives to a spot of the ground, so many metres to the east and to the south of it. */
function givenBy({ power, faces }: Lamp, high: number, right: number, down: number): number {
  const away = Math.hypot(right, down);
  if (away > reach) return 0;
  // As light falls on the ground, and gently to nothing at the end of its reach
  const falls = (high * 3.2) / (away * away + high * high + 0.6) ** 1.5;
  const fades = (1 - (away / reach) ** 2) ** 2;
  // A bit away from the wall: its own stones get nothing, or a sign would be lost on them
  const ahead = faces
    ? Math.max(0, (right * faces[0] + down * faces[1] - 0.35) / Math.max(away, 0.35))
    : 1;
  return power * falls * fades * ahead;
}

for (const lamp of lamps) {
  const [x, y, z] = lamp.at;
  const [i, j] = [Math.floor((x - west) / cell), Math.floor((z - north) / cell)];
  const high = Math.min(9, Math.max(0.7, y - (ground[j * columns + i] ?? 0)));
  for (let row = Math.max(0, j - steps); row <= Math.min(rows - 1, j + steps); row++) {
    for (
      let column = Math.max(0, i - steps);
      column <= Math.min(columns - 1, i + steps);
      column++
    ) {
      const given = givenBy(lamp, high, (column - i) * cell, (row - j) * cell);
      if (given === 0) continue;
      const place = row * columns + column;
      for (const [part, amount] of lamp.colour.entries()) {
        light[place * 3 + part] = (light[place * 3 + part] ?? 0) + amount * given;
      }
      tops[place * 2] = (tops[place * 2] ?? 0) + given;
      tops[place * 2 + 1] = (tops[place * 2 + 1] ?? 0) + given * y;
    }
  }
}

const width = columns * 2;
const pixels = new Uint8Array(width * rows * 3);
for (let row = 0; row < rows; row++) {
  for (let column = 0; column < columns; column++) {
    const place = row * columns + column;
    for (let part = 0; part < 3; part++) {
      // Where many lamps meet it gets brighter and brighter, but never white. And darkness is spread out
      const value = light[place * 3 + part] ?? 0;
      pixels[(row * width + column) * 3 + part] = Math.round(255 * Math.sqrt(1 - Math.exp(-value)));
      const [sum = 0, high = 0] = [tops[place * 2], tops[place * 2 + 1]];
      const top = sum > 1e-5 ? high / sum : (ground[place] ?? 0) + 3;
      pixels[(row * width + columns + column) * 3 + part] = Math.round(
        (255 * Math.min(tallest, top)) / tallest,
      );
    }
  }
}
if (light.some(Number.isNaN)) throw new Error('Some lamp gives something that is not light');
await sharp(pixels, { raw: { width, height: rows, channels: 3 } })
  .avif({ quality: 62, effort: 6 })
  .toFile(output);
console.log(`${lamps.length} lights in a picture of ${width}×${rows}`);
