/** From the render of Blender to the pictures of the home page: the revealed world and the button. */
import path from 'node:path';

import sharp from 'sharp';

const root = path.join(import.meta.dirname, '../..');
const render = path.join(root, 'art/build/home.png');
const output = path.join(root, 'apps/web/public/blueprint');

await Promise.all([
  sharp(render).avif({ quality: 58, effort: 6 }).toFile(path.join(output, 'home-world.avif')),
  sharp(render)
    .extract({ left: 1000, top: 360, width: 1660, height: 386 })
    .resize(774, 180)
    .avif({ quality: 55 })
    .toFile(path.join(output, 'button.avif')),
]);
