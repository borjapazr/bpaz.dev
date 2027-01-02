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
  simplifyPrimitive,
  textureCompress,
  weld,
} from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';

import { wearFurs } from './furs.ts';
import { roundInstances } from './instances.ts';
import { beOne, gatherPalette, hangOnOneSheet, notASheet, type SizeOnSheet } from './one-sheet.ts';
import { lightenPainted, type PaintedLooks } from './painted.ts';
import { gatherCopies, keepStoneApart, layBoulders, plantFoliage } from './stand-ins.ts';

const [input, output] = process.argv.slice(2);
if (!input || !output) throw new Error('Usage: optimise <input folder> <output folder>');

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.decoder': MeshoptDecoder,
  'meshopt.encoder': MeshoptEncoder,
});

/**
 * How much each piece may lose. Under two millimetres of the model nobody can see the difference;
 * people are made of hundreds of small balls, and lose more before it shows.
 */
const looks = { ratio: 0.6, error: 0.0004 };
const looksOf: Readonly<Record<string, typeof looks>> = {
  'grelos.glb': { ratio: 0.5, error: 0.00012 },
  'lp45.glb': { ratio: 0.4, error: 0.0015 },
  // The two cities are where the whole map weighs. Nobody is closer to them than thirty metres
  'vigo.glb': { ratio: 0.52, error: 0.0005 },
  'santiago.glb': { ratio: 0.55, error: 0.00045 },
  // Thousands of flat stones and tiles, and three people who stand still
  'village.glb': { ratio: 0.38, error: 0.0013 },
  // Round people, who are seen from a few metres at most
  'carnival.glb': { ratio: 0.3, error: 0.003 },
  'san-juan.glb': { ratio: 0.2, error: 0.004 },
  'magosto.glb': { ratio: 0.22, error: 0.004 },
  'samain.glb': { ratio: 0.35, error: 0.004 },
  // Neighbours who walk, and are never seen from closer than a few metres
  'people.glb': { ratio: 0.14, error: 0.014 },
  // Her skin is as light as it can be already, and her hair goes over all of it
  'copita.glb': { ratio: 1, error: 0.0001 },
  // The two brothers, who are seen from closer than anybody
  'borja.glb': { ratio: 0.26, error: 0.005 },
  'mauro.glb': { ratio: 0.24, error: 0.004 },
  'father.glb': { ratio: 0.26, error: 0.0045 },
  'mother.glb': { ratio: 0.22, error: 0.0055 },
  // There are a hundred of them, and most are seen from some metres
  'crowd.glb': { ratio: 0.42, error: 0.011 },
  'explorer.glb': { ratio: 0.3, error: 0.003 },
  'fighter.glb': { ratio: 0.3, error: 0.003 },
  'sums.glb': { ratio: 0.42, error: 0.004 },
  // Her spots are painted on her points, so she keeps more of them
  'milker.glb': { ratio: 0.62, error: 0.004 },
  // Seen from some metres, and there are several of them
  'grape-harvest.glb': { ratio: 0.18, error: 0.01 },
  'mr-mars.glb': { ratio: 0.2, error: 0.0095 },
  'speedboat.glb': { ratio: 0.34, error: 0.003 },
  // Two metres from a corner, in the dark
  'night.glb': { ratio: 0.34, error: 0.007 },
  // Made with as little as they need already. The first thing to go would be a sail, or a rope
  'boats.glb': { ratio: 1, error: 0.0001 },
  'galleon.glb': { ratio: 1, error: 0.0001 },
  'offshore.glb': { ratio: 1, error: 0.0001 },
  // From one end of the map to the other: a thousandth of that is as tall as a person
  'neighbours.glb': { ratio: 0.2, error: 0.00006 },
  // Seen from the shore, but the smile of an arroaz is made of few points
  'sea-life.glb': { ratio: 0.62, error: 0.0016 },
};

const kinds = ['young', 'bearded', 'old', 'woman', 'sporty', 'lady', 'gentleman'];
/** Of who is one more among a hundred: the face keeps the most, and the trousers almost nothing. */
const looksOfTheCrowd = [
  ['head', { ratio: 0.37, error: 0.011 }],
  ['chest', { ratio: 0.12, error: 0.03 }],
  ['legs', { ratio: 0.13, error: 0.03 }],
  ...['left', 'right'].flatMap((side) => [
    [`arm-${side}`, { ratio: 0.18, error: 0.05 }] as const,
    [`forearm-${side}`, { ratio: 0.14, error: 0.05 }] as const,
  ]),
] as const;

/** Parts that lose more, or less, than the piece they belong to. What is said here is what they lose, and nothing else. */
const looksOfPart: Readonly<Record<string, typeof looks | PaintedLooks>> = {
  ...Object.fromEntries(
    kinds.flatMap((kind) =>
      looksOfTheCrowd.map(([part, own]) => [`crowd.glb move_${kind}-${part}`, own]),
    ),
  ),
  'mauro.glb move_jumper-one': { ratio: 0.5, error: 0.02 },
  'mauro.glb move_jumper-other': { ratio: 0.5, error: 0.02 },
  // Their faces are what is looked at
  'mauro.glb move_head': { ratio: 0.47, paint: 0.8 },
  'father.glb move_head': { ratio: 0.48, paint: 0.8 },
  'mother.glb move_head': { ratio: 0.38, paint: 0.8 },
  // His face is the one of Borja, with a beard that is painted on its points
  'mr-mars.glb move_head': { ratio: 0.42, paint: 0.8 },
  // And on his heart there is a planet, and not a triangle
  'mr-mars.glb move_shirt': { ratio: 0.36, error: 0.004 },
  'neighbours.glb move_surfer': { ratio: 0.16, error: 0.012 },
  // Four children who go by with their hoods up, and a sheet over a basket
  'toys.glb move_hood': { ratio: 0.42, error: 0.02 },
  'toys.glb move_cloth-open': { ratio: 0.6, error: 0.012 },
};

/**
 * Parts that go out as they are. An arm of the octopus is straight here and curls on the map: every
 * ring of its points is a joint. A ball has no point to spare, and the raincoat was made light once
 * already. The beard of Borja is painted on his skin: with fewer points it would be a stain. And a feather
 * of the magpie is seven lines of points: her drawing is made of them.
 */
const untouched = new Set([
  'sea-life.glb move_arm',
  'mauro.glb move_ball',
  'mauro.glb move_shirt',
  'mother.glb move_glasses',
  'borja.glb move_head',
  'borja.glb move_coat',
  'borja.glb move_sleeve-left',
  'borja.glb move_sleeve-right',
  'toys.glb move_magpie',
  'toys.glb move_magpie-standing',
  'toys.glb move_magpie-head',
  'toys.glb move_magpie-wing',
  'toys.glb move_magpie-hand',
  'toys.glb move_feather',
]);

/**
 * Made of flat faces. Where each one looks can be asked to the card, so it does not travel, and two faces of a box that
 * share a corner share its point too: a third less. Their material says `flatShading`.
 */
const faceted = new Set([
  'boats.glb',
  'galleon.glb',
  'offshore.glb',
  'toys.glb move_tractor',
  'sea-life.glb move_nautilus',
  'sea-life.glb move_bottle',
]);

/** The most dots that a side of a picture keeps, and how many times it may be repeated on a sheet. */
const most = 512;
const fewTimes = 1;

/** From near each picture keeps its dots. One that is seen again and again, as bricks are, goes on its own. */
const asItIs: SizeOnSheet = ({ width, height }, { across, down }) => {
  if (across * down > fewTimes) return null;
  const less = Math.min(1, most / Math.max(width * across, height * down));
  return { width: Math.round(width * less), height: Math.round(height * less) };
};

const kilobytes = async (file: string) => Math.round((await stat(file)).size / 1024);

async function optimiseModel(name: string): Promise<void> {
  const document = await io.read(path.join(input ?? '', name));
  document.setLogger({ debug() {}, info() {}, warn: console.warn, error: console.error });
  await plantFoliage(document, io);
  await layBoulders(document, io);
  gatherCopies(document);
  wearFurs(document);
  // The palette has 8 bits: a colour brighter than white would wrap around and come out blue
  for (const material of document.getRoot().listMaterials()) {
    const [red, green, blue, alpha] = material.getBaseColorFactor();
    material.setBaseColorFactor([Math.min(1, red), Math.min(1, green), Math.min(1, blue), alpha]);
  }
  // Some normals arrive with a fourth number, which no format allows
  for (const node of document.getRoot().listNodes()) {
    const isFaceted = faceted.has(name) || faceted.has(`${name} ${node.getName()}`);
    for (const primitive of node.getMesh()?.listPrimitives() ?? []) {
      if (isFaceted) primitive.setAttribute('NORMAL', null);
      const normal = primitive.getAttribute('NORMAL');
      if (normal?.getType() !== 'VEC4') continue;
      const normals = Array.from({ length: normal.getCount() }, (_, index) =>
        normal.getElement(index, []).slice(0, 3),
      );
      normal.setType('VEC3').setArray(new Float32Array(normals.flat()));
    }
  }
  // What moves on the website stays in the parts it was modelled in
  const moves = document
    .getRoot()
    .listNodes()
    .some((node) => node.getName().startsWith('move_'));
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
    await keepStoneApart(document, () => document.transform(dedup(), palette({ min: 2 })));
    await document.transform(flatten(), join({ keepNamed: moves }), weld());
    // The ones that have their own are already as they have to be: with the ones of the piece too, they would lose twice
    const whole = document
      .getRoot()
      .listNodes()
      .flatMap((node) => {
        const own = looksOfPart[`${name} ${node.getName()}`];
        if (!own && !untouched.has(`${name} ${node.getName()}`)) return [];
        const primitives = node.getMesh()?.listPrimitives() ?? [];
        if (own) {
          for (const primitive of primitives) {
            if ('paint' in own) lightenPainted(primitive, own);
            else simplifyPrimitive(primitive, { simplifier: MeshoptSimplifier, ...own });
          }
        }
        return primitives;
      })
      .map((primitive) => ({ primitive, before: primitive.clone() }));
    await document.transform(
      simplify({ simplifier: MeshoptSimplifier, ...(looksOf[name] ?? looks) }),
    );
    for (const { primitive, before } of whole) {
      primitive.copy(before);
      before.dispose();
    }
    await document.transform(prune());
    // Once they have lost their faces: a sheet for the whole town is as big as the town, and its error with it
    if (!moves) {
      gatherPalette(document);
      await hangOnOneSheet(document, asItIs, 74);
      await beOne(document);
    }
    await document.transform(
      prune(),
      textureCompress({
        encoder: sharp,
        targetFormat: 'webp',
        resize: [512, 512],
        quality: 78,
        pattern: notASheet,
      }),
      meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
    );
  }
  roundInstances(document);
  const root = document.getRoot();
  // Names are notes of whoever modelled it. Only the ones that mean something to the site go out
  for (const thing of [...root.listNodes(), ...root.listMeshes()]) {
    if (!/^(?:pick|solid|night|move|far|season)_/.test(thing.getName())) thing.setName('');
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

/** How much of a picture is kept, when it is not as much as the rest: this one covers every stone, and is seen from near. */
const pictureQuality: Readonly<Record<string, number>> = { 'rock.png': 52 };

async function optimisePicture(name: string): Promise<void> {
  const file = path.join(output ?? '', name.replace('.png', '.avif'));
  await sharp(path.join(input ?? '', name), { limitInputPixels: false })
    .avif({ quality: pictureQuality[name] ?? 44, effort: 6 })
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
