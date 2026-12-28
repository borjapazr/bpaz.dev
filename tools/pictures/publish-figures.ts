/**
 * Takes the figures of the articles, rendered with Blender on nothing, to the website: the page is seen
 * under them, white or blue.
 *
 * Usage: node tools/pictures/publish-figures.ts
 */
import { mkdir, stat } from 'node:fs/promises';
import path from 'node:path';

import sharp from 'sharp';

const root = path.join(import.meta.dirname, '../..');
const figures: Readonly<Record<string, readonly string[]>> = {
  'abliterated-models': ['refusal-before', 'refusal-after'],
};

for (const [article, names] of Object.entries(figures)) {
  const output = path.join(root, 'apps/web/public/articles', article);
  // eslint-disable-next-line no-await-in-loop -- one article after another
  await mkdir(output, { recursive: true });
  // eslint-disable-next-line no-await-in-loop
  const sizes = await Promise.all(
    names.map(async (name) => {
      const file = path.join(output, `${name}.avif`);
      const picture = sharp(path.join(root, 'art/build/articles', `${name}.png`));
      const { width, height } = await picture.metadata();
      // The shadow of a table has no end: before the edge of the picture it has to be nothing
      const fade = Buffer.from(
        `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><filter id="f"><feGaussianBlur stdDeviation="18"/></filter><rect x="40" y="40" width="${width - 80}" height="${height - 80}" rx="60" filter="url(#f)"/></svg>`,
      );
      await picture
        .composite([{ input: fade, blend: 'dest-in' }])
        .avif({ quality: 58, effort: 7 })
        .toFile(file);
      return `${name} ${Math.round((await stat(file)).size / 1024)} KB`;
    }),
  );
  console.log(`${article}: ${sizes.join(', ')}`);
}
