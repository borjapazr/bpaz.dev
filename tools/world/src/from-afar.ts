/**
 * Leaves each town as it is seen from afar: the same things with a third of their faces. The map opens with these, that
 * travel in a moment, and a phone never draws more until somebody comes near.
 *
 * Usage: pnpm --filter @bpaz/world-tools from-afar <folder of published pieces> <output folder>
 */
import { mkdir, stat } from 'node:fs/promises';
import path from 'node:path';

import { type Document, type Node, NodeIO, type Primitive } from '@gltf-transform/core';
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
import type { Rules } from './lighten.ts';
import { beOne, gatherPalette, hangOnOneSheet, isSheet, type SizeOnSheet } from './one-sheet.ts';
import { byColour, pointsOnMap, redraw } from './redraw.ts';

const [input, output] = process.argv.slice(2);
if (!input || !output) throw new Error('Usage: from-afar <folder of pieces> <output folder>');

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.decoder': MeshoptDecoder,
  'meshopt.encoder': MeshoptEncoder,
});

/** A town is made of things, and each one is drawn on its own: `lighten.ts`. */
const things: Rules = { metres: 0.045, smallest: 0.09 };
/** What is only one thing is made lighter all at once: how far a point may be out of its place, in metres. */
interface Skin {
  readonly metres: number;
}
/**
 * The layers of `apps/web/src/world/layers.ts` that have a version from afar. What moves, what is made of copies and
 * what is small already goes as it is.
 */
const layers: Readonly<Record<string, Rules | Skin>> = {
  // Everything stands on it, and a hole between two hills is seen from anywhere
  ground: { metres: 0.09 },
  // Their lines are painted along their points: with too few of them they would dance
  roads: { metres: 0.045 },
  santiago: things,
  arteixo: things,
  vigo: things,
  coruna: things,
  ordes: things,
  village: things,
  details: things,
  stones: things,
  fiesta: things,
  // Its biggest round thing is the basin of a fountain, where each stone and each bit of water has its own colour
  ways: { ...things, small: 1.9 },
  lighthouse: things,
  cave: things,
  grelos: things,
  seller: things,
};

/** A sign that takes ten dots of the screen does not need more than this. */
const signs = 144;
/** And a sheet with all of them, this part of its own. */
const partOfASheet = 0.3;
/** A wall of bricks goes on the sheet as many times as it is seen, and all of them in these dots. A quay, that is long, in more. */
const wall = 160;
const eachBrick = 20;

/** A palette is a row of dots, one for each colour. Made smaller, a white roof was pink: it stays as it came. */
const onItsOwn = /^(?!one-sheet|Palette)/;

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

/** What is left of a skin: the corners that keep its outline. */
function thinOut(document: Document, node: Node, primitive: Primitive, { metres }: Skin): void {
  const position = primitive.getAttribute('POSITION');
  if (!position) return;
  const points = pointsOnMap(node, position);
  const left: number[] = [];
  for (const order of byColour(primitive))
    for (const index of MeshoptSimplifier.simplify(order, points, 3, 0, metres, [
      'ErrorAbsolute',
    ])[0])
      left.push(index);
  primitive.setIndices(
    document
      .createAccessor()
      .setType('SCALAR')
      .setArray(new Uint32Array(left))
      .setBuffer(position.getBuffer()),
  );
  compactPrimitive(primitive);
}

function simplify(document: Document, own: Rules | Skin): [before: number, after: number] {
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
        if ('smallest' in own) redraw(document, node, primitive, own);
        else thinOut(document, node, primitive, own);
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
  const [before, after] = simplify(document, own);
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
      pattern: onItsOwn,
    }),
    ...(isExact
      ? [
          // All but its lines, that in fewer bits disappear
          quantize({
            pattern: /^(?:POSITION|NORMAL|COLOR|TEXCOORD|_LIGHT)(?:_\d+)?$/,
            quantizePosition: 13,
            quantizeNormal: 8,
            quantizeGeneric: 8,
          }),
          reorder({ encoder: MeshoptEncoder }),
        ]
      : [
          meshopt({
            encoder: MeshoptEncoder,
            level: 'medium',
            // From afar a centimetre is nothing, and neither is the last bit of a light
            quantizePosition: 13,
            quantizeNormal: 8,
            quantizeTexcoord: 11,
            quantizeGeneric: 8,
          }),
        ]),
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
