/**
 * The map from straight above, with the material of the roads, which only exists in the website.
 * Blender paints its ground with it.
 *
 * Usage: start `pnpm --filter @bpaz/web dev`, then `node apps/web/build/map-from-above.ts`
 */
import { writeFile } from 'node:fs/promises';
import path from 'node:path';

import { groundArea } from '@bpaz/map-data';
import { chromium } from '@playwright/test';
import type * as Three from 'three';

const [output = path.join(import.meta.dirname, '../../../art/build/top.jpg')] =
  process.argv.slice(2);

const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-gpu'] });
const page = await browser.newPage();
await page.goto('http://localhost:3000/es/world');
await page.waitForSelector('[data-state=complete]', { state: 'attached' });

const picture = await page.evaluate(async ({ west, east, north, south }) => {
  // Addresses of the server of Vite. TypeScript does not know them, so their types are ours
  // It runs inside the browser, so it cannot live outside
  // eslint-disable-next-line unicorn/consistent-function-scoping
  const load = <Module>(address: string): Promise<Module> => import(address);
  const three = await load<typeof Three>('/node_modules/.vite/deps/three.js');
  const { loadOrSkip } = await load<{
    loadOrSkip: (
      layer: object,
      loading: { water: Three.Material; isBuilding: boolean },
    ) => Promise<Three.Group | null>;
  }>('/src/world/scene/land/load-layer.ts');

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
  renderer.render(scene, camera);
  return renderer.domElement.toDataURL('image/jpeg', 0.93);
}, groundArea);

await writeFile(output, Buffer.from(picture.slice(picture.indexOf(',') + 1), 'base64'));
await browser.close();
