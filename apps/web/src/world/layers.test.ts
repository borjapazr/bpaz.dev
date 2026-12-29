import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { brotliCompressSync, constants } from 'node:zlib';

import { festivalIds } from '@bpaz/contracts';
import { describe, expect, it } from 'vitest';

import { layers, layersToStart } from './layers.ts';

const folder = path.join(import.meta.dirname, '../../public/world');

/** What the browser downloads: the piece as `build/compress-world.ts` packs it, and its picture. */
function kilobytes(file: string): number {
  const piece = brotliCompressSync(readFileSync(path.join(folder, `${file}.glb`)), {
    params: { [constants.BROTLI_PARAM_QUALITY]: 9 },
  });
  const picture = path.join(folder, `${file}.avif`);
  return (piece.length + (existsSync(picture) ? statSync(picture).size : 0)) / 1024;
}

const total = (from: number, to?: number) =>
  layers.slice(from, to).reduce((sum, { weight }) => sum + weight, 0);

/** What moves on its own, which comes when the map is complete. */
const moving = ['boats', 'buoys', 'crowd', 'herd', 'neighbours', 'offshore', 'plane', 'vehicles'];
/** Who lives in the sea, who comes at night, and Mauro, who is not always there. */
const hidden = ['mauro', 'night', 'sea-life', 'toys'];
/** What some films left. Each one comes when somebody is near, and the dinosaur always. */
const winks = ['castro', 'dinoseto', 'explorer', 'fighter', 'galleon', 'granary', 'speedboat'];

/** For who greets a magpie twice, and for nobody else. */
const onlyThen = ['partner'];

/** Who is at their door. They travel when somebody comes to the village. */
const atTheirDoor = ['father', 'milker', 'mother', 'mr-mars', 'sums'];

/** The corn is always there: it is part of the fields, that go with the year. */
const seasonal = festivalIds.filter((id) => id !== 'corn');

describe('the layers of the world', () => {
  it('are exactly the files that are published', () => {
    const published = readdirSync(folder).filter((name) => name.endsWith('.glb'));
    const known = [
      ...layers.map(({ file }) => file),
      ...moving,
      ...hidden,
      ...winks,
      ...onlyThen,
      ...atTheirDoor,
      'cornfield',
      ...seasonal,
    ].map((file) => `${file}.glb`);
    expect(known.toSorted()).toEqual(published.toSorted());
  });

  it('are followed by something light that moves', () => {
    expect(moving.reduce((sum, file) => sum + kilobytes(file), 0)).toBeLessThan(230);
  });

  it('and by what the map hides', () => {
    expect(hidden.reduce((sum, file) => sum + kilobytes(file), 0)).toBeLessThan(260);
  });

  it('and what comes when somebody is near is light, because it may come while somebody is moving', () => {
    expect(Math.max(...[...winks, ...atTheirDoor].map(kilobytes))).toBeLessThan(85);
  });

  it('and each festival is a small file of its own (LIF-02)', () => {
    expect(Math.max(kilobytes('cornfield'), ...seasonal.map(kilobytes))).toBeLessThan(40);
  });

  it('declare their real weight', () => {
    for (const { file, weight } of layers) {
      expect(Math.abs(kilobytes(file) - weight)).toBeLessThan(Math.max(4, weight * 0.05));
    }
  });

  it('let the visitor start with a light download, and stay within budget', () => {
    expect(total(0, layersToStart)).toBeLessThan(1500);
    // The pieces of the sketch. With the ones from Blender this has to come down to 5,000
    expect(total(0)).toBeLessThan(6200);
  });
});
