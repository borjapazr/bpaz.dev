import {
  type Object3D,
  Mesh,
  MeshLambertMaterial,
  Texture,
  TextureLoader,
  Vector2,
  type WebGLRenderer,
} from 'three';

import { nextTurn } from './turns.ts';

/** Neither the colour nor the alpha is touched: three.js does that, as with any other picture. */
const asItIs = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' } as const;
/**
 * Rows that go to the graphics card at once, for a picture of four thousand points of width, and how many times in each
 * frame. All the rows of a frame together were twenty milliseconds with the page stuck, and eighty on a slow phone.
 */
const strip = 80;
const stripsInAFrame = 3;
/** From this many points on, one frame is not enough. */
const large = 2_000_000;
/** The ones that are decoded and still have to travel to the card. */
const waiting = new WeakMap<Texture, ImageBitmap>();

/**
 * A picture, already decoded. The usual loader leaves that for the moment when the card needs it, and the
 * ground is of twenty-two million points: the page stopped for a quarter of a second, just when the world
 * was opening. This way it is done aside, and what is large is handed over by `layDown`.
 */
export async function loadPicture(address: string): Promise<Texture> {
  if (typeof createImageBitmap === 'undefined') return new TextureLoader().loadAsync(address);
  const answer = await fetch(address);
  if (!answer.ok) throw new Error(`${address} answered ${answer.status}`);
  const file = await answer.blob();
  try {
    // The card reads from the bottom up, and it cannot turn over what is already decoded
    const bitmap = await createImageBitmap(file, { ...asItIs, imageOrientation: 'flipY' });
    const picture = new Texture(bitmap);
    picture.flipY = false;
    picture.needsUpdate = true;
    if (bitmap.width * bitmap.height > large) {
      picture.source.dataReady = false;
      waiting.set(picture, bitmap);
    }
    return picture;
  } catch {
    // Some browsers do not know how to decode it aside
    return new TextureLoader().loadAsync(address);
  }
}

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

async function handOver(renderer: WebGLRenderer, picture: Texture, bitmap: ImageBitmap) {
  const { width, height } = bitmap;
  const [wantsSmaller, place] = [picture.generateMipmaps, new Vector2()];
  // Room for all of it, and for its smaller copies
  renderer.initTexture(picture);
  picture.generateMipmaps = false;
  for (let row = 0; row < height; row += strip) {
    const rows = Math.min(strip, height - row);
    // eslint-disable-next-line no-await-in-loop -- a few in each frame, each one in its turn: that is the point
    const [part] = await Promise.all([
      createImageBitmap(bitmap, 0, row, width, rows, asItIs),
      (row / strip) % stripsInAFrame === 0 ? nextFrame() : undefined,
    ]);
    // What waits for a frame wakes up inside of it, with everybody else
    // eslint-disable-next-line no-await-in-loop
    await nextTurn();
    const piece = new Texture(part);
    piece.flipY = false;
    piece.colorSpace = picture.colorSpace;
    // The smaller copies are made once, with the last one
    picture.generateMipmaps = wantsSmaller && row + rows >= height;
    renderer.copyTextureToTexture(piece, picture, null, place.set(0, row));
    piece.dispose();
    part.close();
  }
  picture.generateMipmaps = wantsSmaller;
  picture.source.dataReady = true;
  waiting.delete(picture);
}

/** Takes to the card the large pictures of something that is about to be seen, a strip in each frame. */
export async function layDown(renderer: WebGLRenderer, whole: Object3D): Promise<void> {
  const pictures = new Set<Texture>();
  whole.traverse((one) => {
    if (!(one instanceof Mesh)) return;
    if (!(one.material instanceof MeshLambertMaterial)) return;
    const { map } = one.material;
    if (map && waiting.has(map)) pictures.add(map);
  });
  for (const picture of pictures) {
    const bitmap = waiting.get(picture);
    // eslint-disable-next-line no-await-in-loop -- both at once would be too much for a frame
    if (bitmap) await handOver(renderer, picture, bitmap);
  }
}
