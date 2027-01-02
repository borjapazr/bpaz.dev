/**
 * Says whether the map that has just been made is the one that is published. The files are never the same: the light
 * that Blender bakes has a grain, and it gives the faces of a piece in any order. So it looks at what is seen: each point,
 * with its place, its colour and its picture.
 *
 * Usage: `mise run world:same [-- --tidy] [-- art/pieces]`. With `--tidy`, what nobody would see goes back to what is in
 * the repository, and what stays is what has really changed: the history keeps each version of each piece for ever.
 */
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { parseArgs } from 'node:util';

import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';

import { farthest, looksLike, type Picture } from './likeness.ts';

const {
  values: { tidy: isTidying },
  positionals: [world = 'apps/web/public/world'],
} = parseArgs({
  allowPositionals: true,
  options: { tidy: { type: 'boolean', default: false } },
});
const root = path.join(import.meta.dirname, '../../..');
/** More than this in a square of a picture is something that somebody has put there, and not grain. */
const grain = 4;

await MeshoptDecoder.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
const git = (...words: readonly string[]) =>
  execFileSync('git', words, { cwd: root, maxBuffer: 2 ** 28 });
const published = (file: string) => git('show', `HEAD:${file}`);

async function pictureOf(file: Uint8Array): Promise<Picture> {
  const { data, info } = await sharp(file)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

/** Whether what is seen in both is the same. */
async function isAlike(name: string, before: Uint8Array, now: Uint8Array): Promise<boolean> {
  if (name.endsWith('.avif'))
    return farthest(...(await Promise.all([pictureOf(before), pictureOf(now)]))) < grain;
  const [one, other] = await Promise.all([io.readBinary(before), io.readBinary(now)]);
  return looksLike(one, other);
}

const changed = git('diff', '--name-only', '--diff-filter=M', 'HEAD', '--', world)
  .toString()
  .split('\n')
  .filter((file) => /\.(?:glb|avif)$/.test(file));
const [alike, others]: [string[], string[]] = [[], []];
for (const file of changed) {
  // How something is seen from afar is worked out from its light too: it is what it is from near
  const near = file.replace(`${world}/far/`, `${world}/`);
  const isFar = near !== file && file.endsWith('.glb');
  // eslint-disable-next-line no-await-in-loop -- one at a time: a town takes a lot of memory
  const isSame = await isAlike(near, published(near), await readFile(path.join(root, near)));
  (isSame || (isFar && !changed.includes(near)) ? alike : others).push(file);
}

const nameOf = (file: string) => path.relative(world, file);
if (alike.length > 0) console.log(`${alike.length} files are not the same, and look the same`);
if (isTidying && alike.length > 0) {
  git('checkout', '--quiet', 'HEAD', '--', ...alike);
  console.log('They are again as they were');
  // And each one weighs again what it weighed
  if (world.endsWith('public/world')) await import('./weigh.ts');
}
console.log(
  others.length === 0
    ? `All of ${world} looks as it is in the repository`
    : `Not as they are in the repository: ${others.map(nameOf).join(', ')}`,
);
