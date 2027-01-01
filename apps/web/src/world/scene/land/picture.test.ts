import { Mesh, MeshLambertMaterial, Texture } from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { closePictures, halvePictures, handOver, layDown } from './picture.ts';

/** An open picture, as a browser gives it. */
class Bitmap {
  readonly width: number;
  readonly height: number;
  isClosed = false;
  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
  }
  close() {
    this.isClosed = true;
  }
}

/** A wall with a sign of so many points. */
function signOf(width: number, height: number) {
  const bitmap = new Bitmap(width, height);
  const map = new Texture(bitmap);
  return { bitmap, map, wall: new Mesh(undefined, new MeshLambertMaterial({ map })) };
}

/** A card that writes down if each picture went there whole, or only its room. */
function createCard() {
  const said: string[] = [];
  const card = {
    initTexture: ({ source }: Texture) => said.push(source.dataReady ? 'whole' : 'room'),
    copyTextureToTexture: () => said.push('strip'),
  };
  return { card, said };
}
const isNotOver = () => false;

describe('the pictures of the map', () => {
  beforeEach(() => {
    vi.stubGlobal('ImageBitmap', Bitmap);
    vi.stubGlobal('requestAnimationFrame', (next: () => void) => setTimeout(next));
    vi.stubGlobal('createImageBitmap', async (_: Bitmap, ...order: (number | object)[]) =>
      Promise.resolve(new Bitmap(Number(order[2] ?? 1), Number(order[3] ?? 1))),
    );
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('go to the card strip by strip, and are closed here (PRF-19)', async () => {
    const { bitmap, map, wall } = signOf(1000, 1000);
    const { card, said } = createCard();
    await layDown(card, wall, isNotOver);
    expect(said).toEqual(['room', 'strip', 'strip', 'strip', 'strip']);
    expect(map.source.dataReady).toBe(true);
    expect(bitmap.isClosed).toBe(true);
  });

  it('go whole when there is no room to cut them: nothing stays black (DEV-08)', async () => {
    vi.stubGlobal('createImageBitmap', async () => Promise.reject(new Error('There is no room')));
    const { bitmap, map, wall } = signOf(1000, 1000);
    const { card, said } = createCard();
    await layDown(card, wall, isNotOver);
    expect(said).toEqual(['room', 'whole']);
    expect(map.mipmapsAutoUpdate).toBe(true);
    expect(bitmap.isClosed).toBe(true);
  });

  it('do not go to a card that has been given back while they were being opened (DEV-09)', async () => {
    const { bitmap, map } = signOf(1000, 1000);
    const { card, said } = createCard();
    await handOver(card, [map], () => true);
    expect(said).toEqual([]);
    expect(bitmap.isClosed).toBe(true);
  });

  it('stay as they are when there is no room to make them smaller (DEV-08)', async () => {
    vi.stubGlobal('createImageBitmap', async () => Promise.reject(new Error('There is no room')));
    const { bitmap, map, wall } = signOf(1000, 1000);
    await halvePictures(wall);
    expect(map.image).toBe(bitmap);
    expect(bitmap.isClosed).toBe(false);
  });

  it('are closed when nobody is going to see them (PRF-19)', () => {
    const { bitmap, wall } = signOf(10, 10);
    closePictures(wall);
    expect(bitmap.isClosed).toBe(true);
  });
});
