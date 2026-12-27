/**
 * Makes every piece of the world light enough for the web.
 *
 * Usage: pnpm --filter @bpaz/world-tools optimise <folder with GLB and PNG files> <output folder>
 */
import { mkdir, readdir, stat } from 'node:fs/promises';
import path from 'node:path';

import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import {
  dedup,
  flatten,
  join,
  meshopt,
  palette,
  prune,
  quantize,
  reorder,
  simplify,
  textureCompress,
  weld,
} from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';

import { keepRockApart, layBoulders, plantFoliage } from './stand-ins.ts';

const [input, output] = process.argv.slice(2);
if (!input || !output) throw new Error('Usage: optimise <input folder> <output folder>');

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.decoder': MeshoptDecoder,
  'meshopt.encoder': MeshoptEncoder,
});

const kilobytes = async (file: string) => Math.round((await stat(file)).size / 1024);

async function optimiseModel(name: string): Promise<void> {
  const document = await io.read(path.join(input ?? '', name));
  document.setLogger({ debug() {}, info() {}, warn: console.warn, error: console.error });
  await plantFoliage(document, io);
  await layBoulders(document, io);
  // The palette has 8 bits: a colour brighter than white would wrap around and come out blue
  for (const material of document.getRoot().listMaterials()) {
    const [red, green, blue, alpha] = material.getBaseColorFactor();
    material.setBaseColorFactor([Math.min(1, red), Math.min(1, green), Math.min(1, blue), alpha]);
  }
  // Some normals arrive with a fourth number, which no format allows
  for (const mesh of document.getRoot().listMeshes()) {
    for (const primitive of mesh.listPrimitives()) {
      const normal = primitive.getAttribute('NORMAL');
      if (normal?.getType() !== 'VEC4') continue;
      const normals = Array.from({ length: normal.getCount() }, (_, index) =>
        normal.getElement(index, []).slice(0, 3),
      );
      normal.setType('VEC3').setArray(new Float32Array(normals.flat()));
    }
  }
  // Roads carry their markings in each vertex. Those stay exact: in fewer bits they disappear
  const exact = document
    .getRoot()
    .listMeshes()
    .some((mesh) => mesh.listPrimitives().some((primitive) => primitive.getAttribute('_ROAD')));
  if (exact) {
    await document.transform(
      dedup(),
      flatten(),
      join({ keepNamed: false }),
      weld(),
      prune(),
      quantize({ pattern: /^(?:POSITION|NORMAL|COLOR|TEXCOORD)(?:_\d+)?$/, quantizeNormal: 8 }),
      reorder({ encoder: MeshoptEncoder }),
    );
    document
      .createExtension(EXTMeshoptCompression)
      .setRequired(true)
      .setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
  } else {
    await keepRockApart(document, () => document.transform(dedup(), palette({ min: 2 })));
    await document.transform(
      flatten(),
      join({ keepNamed: false }),
      weld(),
      // Under two millimetres of the model nobody can see the difference
      simplify({ simplifier: MeshoptSimplifier, ratio: 0.6, error: 0.0004 }),
      prune(),
      textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [512, 512], quality: 78 }),
      meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
    );
  }
  const root = document.getRoot();
  // Names are notes of whoever modelled it. Only the ones that mean something to the site go out
  for (const thing of [...root.listNodes(), ...root.listMeshes()]) {
    if (!/^(?:pick|solid|night|move|far)_/.test(thing.getName())) thing.setName('');
  }
  const file = path.join(output ?? '', name);
  await io.write(file, document);
  const primitives = root.listMeshes().flatMap((mesh) => mesh.listPrimitives());
  const triangles = primitives.reduce(
    (total, primitive) => total + (primitive.getIndices()?.getCount() ?? 0) / 3,
    0,
  );
  console.log(
    `${name.padEnd(18)} ${String(await kilobytes(file)).padStart(6)} KB  ${String(primitives.length).padStart(4)} parts  ${Math.round(triangles).toLocaleString('en')} triangles  ${root.listTextures().length} textures`,
  );
}

async function optimisePicture(name: string): Promise<void> {
  const file = path.join(output ?? '', name.replace('.png', '.avif'));
  await sharp(path.join(input ?? '', name), { limitInputPixels: false })
    .avif({ quality: 44, effort: 6 })
    .toFile(file);
  console.log(`${path.basename(file).padEnd(18)} ${String(await kilobytes(file)).padStart(6)} KB`);
}

await mkdir(output, { recursive: true });
for (const name of (await readdir(input)).toSorted()) {
  // One at a time: each model needs a lot of memory
  // eslint-disable-next-line no-await-in-loop
  if (name.endsWith('.glb')) await optimiseModel(name);
  // eslint-disable-next-line no-await-in-loop
  else if (name.endsWith('.png')) await optimisePicture(name);
}
