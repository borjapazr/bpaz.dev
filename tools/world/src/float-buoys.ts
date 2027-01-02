/**
 * Leaves ready what comes some days, and the buoys. All of it is as the sketch made it, except for the sign that is
 * modelled here. And it puts the buoys on their water, in the order of the articles, for the picture of the home page.
 *
 * Usage: node tools/world/src/float-buoys.ts <folder of raw pieces> <output folder> <folder of the pieces of the map>
 */
import { copyFile, mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';

import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';

import { addSign, floatBuoys } from './amend/buoys.ts';
import { needs } from './needs.ts';

const [input, output, still] = process.argv.slice(2);
if (!input || !output || !still)
  throw new Error('Usage: float-buoys <folder of raw pieces> <output folder> <folder of the map>');
const drop = path.join(import.meta.dirname, '../../../art/pieces/drop.glb');
const file = 'buoys.glb';
needs(
  { file: path.join(input, file), how: 'It is one of the pieces that the map begins with.' },
  { file: drop, how: 'Run `mise run world:model` first.' },
);

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
await Promise.all([output, still].map((folder) => mkdir(folder, { recursive: true })));
const others = (await readdir(input)).filter((name) => name.endsWith('.glb') && name !== file);
await Promise.all(others.map((name) => copyFile(path.join(input, name), path.join(output, name))));

const buoys = await io.read(path.join(input, file));
addSign(buoys, await io.read(drop));
await io.write(path.join(output, file), buoys);
await floatBuoys(buoys);
await io.write(path.join(still, 'buoys-at-sea.glb'), buoys);
console.log(`the buoys, and ${others.length} more that come some days`);
