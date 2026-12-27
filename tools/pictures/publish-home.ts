/**
 * From the renders of Blender to the pictures of the website: the two sheets of the revealed world,
 * the close-ups of what the texts talk about, and the button. The east is a file of its own: most
 * visits never look that way.
 */
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

import sharp from 'sharp';

import { sheets } from '../../apps/web/src/blueprint/domain/sheet.ts';
import { closeUps } from '../../apps/web/src/blueprint/domain/spots.ts';

const root = path.join(import.meta.dirname, '../..');
const build = path.join(root, 'art/build');
const render = path.join(build, 'home.png');
const output = path.join(root, 'apps/web/public/blueprint');
const { width: pixels, height } = await sharp(render).metadata();
const density = pixels / sheets.east.to;
await mkdir(path.join(output, 'close-ups'), { recursive: true });

await Promise.all([
  ...Object.entries(sheets).map(([name, { from, to }]) =>
    sharp(render)
      .extract({ left: from * density, top: 0, width: (to - from) * density, height })
      .avif({ quality: 58, effort: 6 })
      .toFile(path.join(output, `${name}-world.avif`)),
  ),
  ...closeUps.map((id) =>
    sharp(path.join(build, 'close-ups', `${id}.png`))
      // Two pixels for each one of the drawing, which is all that a good screen can show
      .resize(1000)
      .avif({ quality: 48, effort: 6 })
      .toFile(path.join(output, 'close-ups', `${id}.avif`)),
  ),
  sharp(render)
    .extract({ left: 1000, top: 360, width: 1660, height: 386 })
    .resize(774, 180)
    .avif({ quality: 55 })
    .toFile(path.join(output, 'button.avif')),
]);
