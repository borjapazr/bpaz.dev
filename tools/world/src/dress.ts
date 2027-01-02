/**
 * Puts on each piece the light that Blender baked, and leaves the world ready for the website.
 *
 * Usage: pnpm --filter @bpaz/world-tools dress <pieces> <light> <output folder>
 */
import { copyFile, mkdir, readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

import { type Document, NodeIO, type Primitive } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
import { z } from 'zod';

const [pieces, light, output] = process.argv.slice(2);
if (!pieces || !light || !output) throw new Error('Usage: dress <pieces> <light> <output folder>');

/** Steps of shadow. More of them only make the download heavier. */
const levels = 9;

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });

function shade(document: Document, primitive: Primitive, seen: Uint8Array): void {
  const buffer = document.getRoot().listBuffers()[0] ?? document.createBuffer();
  primitive.setAttribute(
    '_LIGHT',
    document
      .createAccessor()
      .setType('SCALAR')
      .setNormalized(true)
      .setArray(Uint8Array.from(seen, (sky) => Math.round((sky / 255) * levels) * (255 / levels)))
      .setBuffer(buffer),
  );
}

async function dressPiece(file: string, points: Record<string, string>): Promise<void> {
  const document = await io.read(path.join(pieces ?? '', file));
  for (const [number, mesh] of document.getRoot().listMeshes().entries()) {
    const baked = points[number];
    if (baked === undefined) continue;
    const seen = Buffer.from(baked, 'base64');
    let start = 0;
    for (const primitive of mesh.listPrimitives()) {
      const count = primitive.getAttribute('POSITION')?.getCount() ?? 0;
      // Roads are painted by their own shader, and it does not look at this
      if (!primitive.getAttribute('_ROAD')) {
        shade(document, primitive, seen.subarray(start, start + count));
      }
      start += count;
    }
    if (start !== seen.length) throw new Error(`${file}: mesh ${number} changed since the bake`);
  }
  await io.write(path.join(output ?? '', file), document);
}

const lightOf = (name: string) => path.join(light, `${name}.png`);

/** The ground is a picture already, so its light goes on top, at half its size: it is soft. */
async function dressGround(): Promise<void> {
  const darkest = 0.3;
  const ground = sharp(path.join(pieces ?? '', 'ground.avif'), { limitInputPixels: false });
  const { width, height } = await ground.metadata();
  const shadows = await sharp(lightOf('ground'))
    .resize(width, height, { fit: 'fill' })
    .linear(1 - darkest, 255 * darkest)
    .toColourspace('srgb')
    .removeAlpha()
    .toBuffer();
  await ground
    .composite([{ input: shadows, blend: 'multiply' }])
    .avif({ quality: 40, effort: 6 })
    .toFile(path.join(output ?? '', 'ground.avif'));
}

const baked = z
  .record(z.string(), z.record(z.string(), z.string()))
  .parse(JSON.parse(await readFile(path.join(light, 'points.json'), 'utf8')));

/**
 * The website moves the buoys itself, one per article: these ones stand still, and they are only for the
 * pictures, from `float-buoys.ts`. And the Borja of the sketch has retired: his own is in `art/pieces/borja.py`.
 */
const onlyForPictures = new Set(['borja.glb', 'buoys-at-sea.glb']);

await mkdir(output, { recursive: true });
const files = (await readdir(pieces)).filter((file) => !onlyForPictures.has(file));
await Promise.all([
  ...files
    .filter((file) => file.endsWith('.glb'))
    .map((file) => dressPiece(file, baked[path.parse(file).name] ?? {})),
  dressGround(),
  copyFile(path.join(pieces, 'beyond.avif'), path.join(output, 'beyond.avif')),
  sharp(lightOf('shore')).greyscale().avif({ quality: 60 }).toFile(path.join(output, 'shore.avif')),
]);
console.log(`${files.length} pieces dressed`);
