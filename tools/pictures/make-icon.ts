/**
 * Makes two things out of `favicon.svg`, only when the drawing changes:
 *
 * - `favicon.ico`: what some search engines and feed readers ask for without having read the page, which has better ones.
 * - `icons/maskable.png`: the one that Android cuts as it likes, when the site is installed.
 *
 * And the ones of its shortcuts, out of the small drawings of the site: `shared/install/manifest-of.ts`.
 *
 * Usage: node tools/pictures/make-icon.ts
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

import sharp from 'sharp';

import { drawings } from '../../apps/web/src/shared/ui/line-drawings.ts';

const files = path.join(import.meta.dirname, '../../apps/web/public');
const sizes = [16, 32, 48];
const pictures = await Promise.all(
  sizes.map(async (size) =>
    sharp(path.join(files, 'favicon.svg'), { density: 72 * 4 })
      .resize(size)
      .png({ compressionLevel: 9 })
      .toBuffer(),
  ),
);

/** An ICO is a list of PNGs: six bytes that say how many, sixteen for each one, and then all of them. */
const list = Buffer.alloc(6 + 16 * sizes.length);
list.writeUInt16LE(1, 2);
list.writeUInt16LE(sizes.length, 4);
let from = list.length;
for (const [index, size] of sizes.entries()) {
  const at = 6 + 16 * index;
  const length = pictures[index]?.length ?? 0;
  list.writeUInt8(size, at);
  list.writeUInt8(size, at + 1);
  list.writeUInt16LE(1, at + 4);
  list.writeUInt16LE(32, at + 6);
  list.writeUInt32LE(length, at + 8);
  list.writeUInt32LE(from, at + 12);
  from += length;
}
await writeFile(path.join(files, 'favicon.ico'), Buffer.concat([list, ...pictures]));

/** Whatever the shape, what is at less than 40 % from the middle is seen. The blue gets to the edges, and the rest fits there. */
const drawing = await readFile(path.join(files, 'favicon.svg'), 'utf8');
const [, ground, lighthouse] = /(<rect[^>]*>)(.*)<\/svg>/s.exec(drawing) ?? [];
if (!ground || !lighthouse)
  throw new Error('The drawing is not a ground with a lighthouse any more');
const whole = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">${ground.replace(/ rx="\d+"/, '')}<g transform="translate(16 16) scale(.74) translate(-16 -15.5)">${lighthouse}</g></svg>`;
await sharp(Buffer.from(whole), { density: 72 * 16 })
  .resize(512)
  .png({ compressionLevel: 9, palette: true })
  .toFile(path.join(files, 'icons/maskable.png'));

const shortcuts = { world: drawings.pin, writing: drawings.buoy, jen: drawings.nest };
await Promise.all(
  Object.entries(shortcuts).map(([name, line]) =>
    sharp(
      Buffer.from(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><circle cx="12" cy="12" r="12" fill="#15389b"/><path transform="translate(12 12) scale(.6) translate(-12 -12)" d="${line}" fill="none" stroke="#f1f5fb" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
      ),
      { density: 72 * 8 },
    )
      .resize(96)
      .png({ compressionLevel: 9, palette: true })
      .toFile(path.join(files, `icons/to-${name}.png`)),
  ),
);
