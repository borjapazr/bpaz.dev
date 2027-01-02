/**
 * Puts the map right where it made no sense: quays closed by their own kerb, roads that ended in
 * nothing, stairs that the hill had swallowed. What is taken away, dug and painted is a list,
 * `amend/amendments.ts`; what comes instead is modelled in `art/pieces/ways.py`.
 *
 * Usage: pnpm --filter @bpaz/world-tools amend <folder of raw pieces> <output folder>
 */
import { mkdir, readdir } from 'node:fs/promises';
import path from 'node:path';

import { type Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { prune } from '@gltf-transform/functions';
import { MeshoptDecoder } from 'meshoptimizer';
import sharp from 'sharp';

import { bringPiece, paintAsTheSketch } from './amend/bring.ts';
import { clearCampus } from './amend/campus.ts';
import { digGround, Ground, layOnGround, worked } from './amend/ground.ts';
import { humpsUnder } from './amend/humps.ts';
import { ageStone } from './amend/old-stone.ts';
import { paintGround } from './amend/paint.ts';
import { parkCars } from './amend/park.ts';
import { sendHome } from './amend/people.ts';
import { digBed, layRivers, readRivers, shoreOf } from './amend/rivers.ts';
import { movePlants, moveThings, openWalls, takeAway } from './amend/take-away.ts';
import { endStreets } from './amend/turning-circle.ts';
import { needs } from './needs.ts';

const [input, output] = process.argv.slice(2);
if (!input || !output) throw new Error('Usage: amend <folder of raw pieces> <output folder>');
needs(
  ...['ground.glb', 'ground.webp', 'rivers.glb', 'beyond.webp'].map((name) => ({
    file: path.join(input, name),
    how: 'The map begins with these pieces. They are in `art/base`, unless WORLD_RAW says another folder.',
  })),
);

const repository = path.join(import.meta.dirname, '../../..');
await MeshoptDecoder.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
await mkdir(output, { recursive: true });
const files = await readdir(input);

const shapesOf = (document: Document) =>
  document
    .getRoot()
    .listMeshes()
    .flatMap((mesh) => mesh.listPrimitives());

const water = shapesOf(await io.read(path.join(input, 'rivers.glb')));
const rivers = water.flatMap((primitive) => readRivers(primitive));
const shore = shoreOf(rivers);

const land = await io.read(path.join(input, 'ground.glb'));
const [before, ground] = [new Ground(), new Ground()];
for (const primitive of shapesOf(land)) before.add(primitive);
const moved = digGround(shapesOf(land), (x, y, z) => digBed(shore, x, worked(x, y, z), z));
for (const primitive of shapesOf(land)) ground.add(primitive);
console.log(`ground         ${moved} points moved`);

/** What the ground has gone down, or up, under a thing. */
const raised = (x: number, z: number) => (ground.at(x, z) ?? 0) - (before.at(x, z) ?? 0);
const isWet = (x: number, z: number) => (shore(x, z)?.away ?? 9) < 0.15;

for (const file of files.filter((name) => name.endsWith('.glb') && name !== 'ground.glb')) {
  const document = await io.read(path.join(input, file));
  const { name } = path.parse(file);
  const gone = takeAway(document, name) + sendHome(document);
  const carried = moveThings(document, name, ground);
  if (carried > 0) console.log(`${name.padEnd(14)} ${carried} things in their right place`);
  const open = openWalls(document, name);
  if (open > 0) console.log(`${name.padEnd(14)} ${open} faces of a wall that closed an arch out`);
  if (name === 'arteixo') {
    console.log(`${name.padEnd(14)} ${clearCampus(document)} things of the old campus out`);
    bringPiece(document, await io.read(path.join(repository, 'art/pieces/inditex.glb')));
  }
  // The castle of San Antón is as old as the cathedral
  if (name === 'coruna')
    console.log(`${name.padEnd(14)} ${ageStone(document)} points of old stone`);
  if (name === 'coruna')
    bringPiece(document, await io.read(path.join(repository, 'art/pieces/tower.glb')));
  if (name === 'antenna') {
    const mars = await io.read(path.join(repository, 'art/pieces/mars.glb'));
    bringPiece(document, paintAsTheSketch(mars));
  }
  if (name === 'santiago')
    console.log(`${name.padEnd(14)} ${ageStone(document)} points of old stone`);
  const plants = document
    .getRoot()
    .listNodes()
    .reduce((sum, node) => sum + movePlants(node, { raised, isWet }), 0);
  if (name === 'rivers') {
    for (const primitive of shapesOf(document)) layRivers(document, primitive, rivers);
  }
  if (gone > 0) await document.transform(prune());
  const laid = name === 'roads' ? shapesOf(document) : [];
  const points = laid.reduce((sum, primitive) => sum + layOnGround(primitive, before), 0);
  if (name === 'roads') {
    const { came, went } = endStreets(document);
    console.log(`${name.padEnd(14)} ${came} faces of the circles where streets end, for ${went}`);
  }
  await io.write(path.join(output, file), document);
  if (gone + plants + points > 0) {
    console.log(
      `${name.padEnd(14)} ${gone} things out, ${plants} plants and ${points} points moved`,
    );
  }
}

const ways = await io.read(path.join(repository, 'art/pieces/ways.glb'));
const vehicles = await io.read(path.join(repository, 'apps/web/public/world/vehicles.glb'));
await parkCars(ways, vehicles, ground);
// They came packed for the web, and here everything is still in the open
ways.createExtension(EXTMeshoptCompression).dispose();
await ways.transform(prune());
await io.write(path.join(output, 'ways.glb'), ways);

// Everything that is laid on the ground is in its place, and no hump comes through it
const floors = await Promise.all(
  ['roads', 'arteixo'].map((name) => io.read(path.join(output, `${name}.glb`))),
);
const lower = humpsUnder(ground, floors.flatMap(shapesOf));
const humps = digGround(shapesOf(land), (x, y, z) => y - lower(x, z));
await io.write(path.join(output, 'ground.glb'), land);
console.log(`ground         ${humps} points that came through a road`);

const picture = sharp(path.join(input, 'ground.webp'), { limitInputPixels: false }).removeAlpha();
const { data, info } = await picture.raw().toBuffer({ resolveWithObject: true });
paintGround({ data, width: info.width, height: info.height }, rivers);
await sharp(data, { raw: { width: info.width, height: info.height, channels: 3 } })
  .png({ compressionLevel: 3 })
  .toFile(path.join(output, 'ground.png'));
console.log(`ground.png     painted, with the banks of ${rivers.length} rivers`);

// The far land is not touched. The rest of the way is made with PNG, and with the channel that it had
await sharp(path.join(input, 'beyond.webp'))
  .ensureAlpha()
  .png({ compressionLevel: 3 })
  .toFile(path.join(output, 'beyond.png'));
