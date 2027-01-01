/**
 * The map from straight above, with the material of the roads, which only exists in the website.
 * Blender paints its ground with it.
 *
 * Usage: `pnpm dev` in a terminal, and `mise run world:ground` in another one
 */
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

import { groundArea } from '@bpaz/map-data';
import { chromium } from '@playwright/test';
import type * as Three from 'three';

const [output = path.join(import.meta.dirname, '../../../art/build/top.jpg')] =
  process.argv.slice(2);
const site = 'http://localhost:3000/es/world';

const isServed = await fetch(site).then(
  ({ ok }) => ok,
  () => false,
);
if (!isServed) {
  console.error(`Nobody answers in ${site}. Start \`pnpm dev\` in another terminal`);
  process.exit(1);
}

const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] });
const page = await browser.newPage();
await page.goto(site);
await page.waitForSelector('[data-state=complete]', { state: 'attached' });

const picture = await page.evaluate(async ({ west, east, north, south }) => {
  // Addresses of the server of Vite. TypeScript does not know them, so their types are ours
  // It runs inside the browser, so it cannot live outside
  // eslint-disable-next-line unicorn/consistent-function-scoping
  const load = <Module>(address: string): Promise<Module> => import(address);
  const three = await load<typeof Three>('/node_modules/.vite/deps/three.js');
  const { loadOrSkip, forgetPictures } = await load<{
    loadOrSkip: (
      layer: object,
      loading: { water: Three.Material; isBuilding: boolean },
    ) => Promise<Three.Group | null>;
    forgetPictures: () => void;
  }>('/src/world/scene/land/load-layer.ts');
  const { layDown } = await load<{
    layDown: (
      card: Three.WebGLRenderer,
      whole: Three.Object3D,
      isOver: () => boolean,
    ) => Promise<void>;
  }>('/src/world/scene/land/picture.ts');
  // The map of this page has closed its pictures as soon as they were on its card, and here there is another one
  forgetPictures();

  const scene = new three.Scene().add(new three.AmbientLight('white', Math.PI));
  const layers = await Promise.all(
    ['ground', 'roads'].map((file) =>
      loadOrSkip({ file }, { water: new three.Material(), isBuilding: false }),
    ),
  );
  scene.add(...layers.filter((layer) => layer !== null));

  const [across, along] = [east - west, south - north];
  const camera = new three.OrthographicCamera(
    -across / 2,
    across / 2,
    along / 2,
    -along / 2,
    1,
    400,
  );
  camera.position.set((west + east) / 2, 200, (north + south) / 2);
  camera.up.set(0, 0, -1);
  camera.lookAt(camera.position.x, 0, camera.position.z);

  const renderer = new three.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  // Browsers refuse canvases much bigger than this
  renderer.setSize(4900, Math.round((4900 * along) / across), false);
  // A large picture waits until somebody takes it to the card. Without this the ground is black
  await layDown(renderer, scene, () => false);
  renderer.render(scene, camera);
  return renderer.domElement.toDataURL('image/jpeg', 0.93);
}, groundArea);

await mkdir(path.dirname(output), { recursive: true });
await writeFile(output, Buffer.from(picture.slice(picture.indexOf(',') + 1), 'base64'));
await browser.close();
