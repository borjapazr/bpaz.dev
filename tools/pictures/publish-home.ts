/**
 * From the renders of Blender to the pictures of the website: the two sheets of the revealed world,
 * the close-ups of what the texts talk about, and the button. The east is a file of its own: most
 * visits never look that way. For good screens there are two things more, that nobody else downloads:
 * the whole country in detail, in pieces, and the close-ups in big.
 */
import { mkdir } from 'node:fs/promises';
import path from 'node:path';

import sharp from 'sharp';

import { sheets } from '../../apps/web/src/blueprint/domain/sheet.ts';
import { closeUps, spotOf } from '../../apps/web/src/blueprint/domain/spots.ts';
import { detail, tiles } from '../../apps/web/src/blueprint/domain/tiles.ts';

const root = path.join(import.meta.dirname, '../..');
const build = path.join(root, 'art/build');
const render = path.join(build, 'home.png');
const output = path.join(root, 'apps/web/public/blueprint');
/** The button is of every page, so its picture goes with the code. */
const pictures = path.join(root, 'apps/web/src/shared/ui/pictures');
const { width: pixels, height } = await sharp(render).metadata();
const density = pixels / sheets.east.to;
const shown = closeUps.flatMap((id) => spotOf(id)?.picture ?? []);
await mkdir(path.join(output, 'close-ups'), { recursive: true });
await mkdir(path.join(output, 'tiles'), { recursive: true });

await Promise.all([
  ...Object.entries(sheets).map(([name, { from, to }]) =>
    sharp(render)
      .extract({ left: from * density, top: 0, width: (to - from) * density, height })
      .avif({ quality: 58, effort: 6 })
      .toFile(path.join(output, `${name}-world.avif`)),
  ),
  // Two pixels for each one of the drawing on the screen of a laptop, and on one of the big ones
  ...[
    { size: 1000, quality: 48, name: '' },
    { size: 1700, quality: 44, name: '-big' },
  ].flatMap(({ size, quality, name }) =>
    shown.map((id) =>
      sharp(path.join(build, 'close-ups', `${id}.png`))
        .resize(size)
        .avif({ quality, effort: 6 })
        .toFile(path.join(output, 'close-ups', `${id}${name}.avif`)),
    ),
  ),
  ...tiles.map(({ id, width }) =>
    sharp(path.join(build, 'tiles', `${id}.png`))
      .resize(width * detail.tile)
      .avif({ quality: 44, effort: 6 })
      .toFile(path.join(output, 'tiles', `${id}.avif`)),
  ),
  sharp(render)
    .extract({ left: 1000, top: 360, width: 1660, height: 386 })
    .resize(774, 180)
    .avif({ quality: 45, effort: 6 })
    .toFile(path.join(pictures, 'button.avif')),
]);
