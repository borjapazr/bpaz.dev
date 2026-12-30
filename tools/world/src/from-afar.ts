/**
 * Leaves each town as it is seen from afar: the same shapes with an eighth of their faces. The map opens with these,
 * that travel in a moment, and a phone never draws more until somebody comes near.
 *
 * Usage: pnpm --filter @bpaz/world-tools from-afar <folder of published pieces> <output folder>
 */
import { mkdir, stat } from 'node:fs/promises';
import path from 'node:path';

import { type Document, NodeIO, type Primitive } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import {
  compactPrimitive,
  dequantize,
  meshopt,
  prune,
  quantize,
  reorder,
  textureCompress,
  weld,
} from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';

import { isFar } from './far.ts';
import {
  beOne,
  gatherPalette,
  hangOnOneSheet,
  isSheet,
  notASheet,
  type SizeOnSheet,
} from './one-sheet.ts';

const [input, output] = process.argv.slice(2);
if (!input || !output) throw new Error('Usage: from-afar <folder of pieces> <output folder>');

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.decoder': MeshoptDecoder,
  'meshopt.encoder': MeshoptEncoder,
});

/** Metres that a point may be out of its place, and the part of the faces that is worth keeping at the most. */
interface Looks {
  readonly metres: number;
  readonly ratio: number;
}
const looks: Looks = { metres: 0.07, ratio: 0.12 };
/**
 * The layers of `apps/web/src/world/layers.ts` that have a version from afar. What moves, what is made of copies and
 * what is small already goes as it is.
 */
const layers: Readonly<Record<string, Partial<Looks>>> = {
  // Everything stands on it, and a hole between two hills is seen from anywhere
  ground: { metres: 0.045, ratio: 0.2 },
  // Their lines are painted along their points: with too few of them they would dance
  roads: { metres: 0.03, ratio: 0.25 },
  santiago: {},
  arteixo: {},
  vigo: {},
  coruna: {},
  ordes: {},
  village: {},
  details: {},
  stones: {},
  fiesta: {},
  ways: {},
  lighthouse: {},
  cave: { metres: 0.09 },
  grelos: {},
  seller: {},
};

/** A sign that takes ten dots of the screen does not need more than this. */
const signs = 96;
/** And a sheet with all of them, this part of its own. */
const partOfASheet = 0.3;
/** A wall of bricks goes on the sheet as many times as it is seen, and all of them in these dots. A quay, that is long, in more. */
const wall = 160;
const eachBrick = 20;

const fromAfar: SizeOnSheet = ({ width, height }, { across, down }, isWhole) => {
  const longest = Math.max(width, height);
  const room = Math.max(wall, eachBrick * Math.max(across, down));
  const less = isWhole
    ? partOfASheet
    : Math.min(1, signs / longest, room / Math.max(width * across, height * down));
  return {
    width: Math.max(4, Math.round(width * less)),
    height: Math.max(4, Math.round(height * less)),
  };
};

const trianglesOf = (primitive: Primitive) => (primitive.getIndices()?.getCount() ?? 0) / 3;

/**
 * The faces of a primitive, by what they are painted with. Its colours are dots of a tiny picture, one next to the
 * other: a face with a corner in each of two of them would have all the ones that are between them.
 */
function byColour(primitive: Primitive): readonly Uint32Array[] {
  const order = [...(primitive.getIndices()?.getArray() ?? [])];
  const places = primitive.getAttribute('TEXCOORD_0');
  if (!places || !primitive.getMaterial()?.getName().startsWith('Palette')) {
    return [new Uint32Array(order)];
  }
  const groups = new Map<string, number[]>();
  for (let first = 0; first + 2 < order.length; first += 3) {
    const [a = 0, b = 0, c = 0] = order.slice(first, first + 3);
    const [across = 0, down = 0] = places.getElement(a, []);
    const name = `${across.toFixed(3)} ${down.toFixed(3)}`;
    const own = groups.get(name) ?? [];
    own.push(a, b, c);
    groups.set(name, own);
  }
  return [...groups.values()].map((own) => new Uint32Array(own));
}

/** What is left of a primitive: the corners that keep its outline, and nothing smaller than the error. */
function lighten(document: Document, primitive: Primitive, { metres, ratio }: Looks): void {
  const position = primitive.getAttribute('POSITION');
  if (!position) return;
  const points = Float32Array.from(position.getArray() ?? []);
  const left: number[] = [];
  for (const order of byColour(primitive)) {
    const wanted = Math.min(order.length, Math.max(12, Math.round((order.length * ratio) / 3) * 3));
    const [few] = MeshoptSimplifier.simplify(order, points, 3, wanted, metres, [
      'ErrorAbsolute',
      // Each wall of a house has corners of its own, and none of them could go without this
      'Permissive',
      'Prune',
    ]);
    for (const corner of few) left.push(corner);
  }
  if (left.length === 0) {
    primitive.dispose();
    return;
  }
  primitive.setIndices(
    document
      .createAccessor()
      .setType('SCALAR')
      .setArray(new Uint32Array(left))
      .setBuffer(position.getBuffer()),
  );
  compactPrimitive(primitive);
}

function simplify(document: Document, own: Looks): [before: number, after: number] {
  let [before, after] = [0, 0];
  for (const node of document.getRoot().listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    const primitives = mesh.listPrimitives();
    if (node.getExtension('EXT_mesh_gpu_instancing')) {
      // Of what repeats only the shape from afar is left. The other one comes with the whole piece
      if (primitives.some(isFar)) {
        for (const primitive of primitives) if (!isFar(primitive)) primitive.dispose();
      }
      continue;
    }
    for (const primitive of primitives) {
      before += trianglesOf(primitive);
      // Two triangles for each sign: there is nothing to take away
      if (!isSheet(primitive.getMaterial()?.getBaseColorTexture())) {
        lighten(document, primitive, own);
      }
      if (!primitive.isDisposed()) after += trianglesOf(primitive);
    }
    if (mesh.listPrimitives().length === 0) node.dispose();
  }
  return [before, after];
}

await mkdir(output, { recursive: true });
let total = 0;
for (const [name, own] of Object.entries(layers)) {
  // One at a time: each model needs a lot of memory
  // eslint-disable-next-line no-await-in-loop
  const document = await io.read(path.join(input, `${name}.glb`));
  document.setLogger({ debug() {}, info() {}, warn() {}, error: console.error });
  // eslint-disable-next-line no-await-in-loop
  await document.transform(dequantize(), weld());
  const [before, after] = simplify(document, { ...looks, ...own });
  // What the roads say in each point stays exact, as in the whole piece
  const isExact = name === 'roads';
  document.createExtension(EXTMeshoptCompression).dispose();
  // eslint-disable-next-line no-await-in-loop
  await document.transform(prune());
  if (!isExact) {
    // A face more behind each roof is nothing at a hundred metres, and with it all that is painted is one thing
    for (const material of document.getRoot().listMaterials()) material.setDoubleSided(true);
    gatherPalette(document);
    // eslint-disable-next-line no-await-in-loop
    await hangOnOneSheet(document, fromAfar, 58);
    // eslint-disable-next-line no-await-in-loop
    await beOne(document);
  }
  // eslint-disable-next-line no-await-in-loop
  await document.transform(
    prune(),
    textureCompress({
      encoder: sharp,
      targetFormat: 'webp',
      resize: [signs, signs],
      quality: 72,
      pattern: notASheet,
    }),
    ...(isExact
      ? [
          quantize({ pattern: /^(?:POSITION|NORMAL|COLOR|TEXCOORD)(?:_\d+)?$/, quantizeNormal: 8 }),
          reorder({ encoder: MeshoptEncoder }),
        ]
      : [meshopt({ encoder: MeshoptEncoder, level: 'medium' })]),
  );
  if (isExact) {
    document
      .createExtension(EXTMeshoptCompression)
      .setRequired(true)
      .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  }
  const file = path.join(output, `${name}.glb`);
  // eslint-disable-next-line no-await-in-loop
  await io.write(file, document);
  // eslint-disable-next-line no-await-in-loop
  const { size } = await stat(file);
  total += size;
  console.log(
    `${name.padEnd(12)} ${Math.round(before).toLocaleString('en').padStart(8)} faces, from afar ${Math.round(after).toLocaleString('en').padStart(7)}, ${Math.round(size / 1024)} KB`,
  );
}
// Seen from afar, and on the screen of a phone, a quarter of the dots of the ground are all the ones that there are. The
// land around is only for a phone: on a computer it is always the same
const pictures = await Promise.all(
  Object.entries({ ground: 2048, beyond: 1024 }).map(async ([name, width]) =>
    sharp(path.join(input, `${name}.avif`), { limitInputPixels: false })
      .resize({ width })
      .avif({ quality: 48, effort: 6 })
      .toFile(path.join(output, `${name}.avif`)),
  ),
);
total += pictures.reduce((sum, { size }) => sum + size, 0);
console.log(
  `All of them ${Math.round(total / 1024)} KB, with pictures of ${pictures.map(({ width, height }) => `${width}×${height}`).join(' and ')}`,
);
