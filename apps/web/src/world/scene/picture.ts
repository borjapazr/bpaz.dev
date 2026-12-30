import {
  type Object3D,
  Mesh,
  MeshLambertMaterial,
  Texture,
  TextureLoader,
  Vector2,
  type WebGLRenderer,
} from 'three';

import { insist } from '../insist.ts';
import { nextTurn } from './turns.ts';

/** Neither the colour nor the alpha is touched: three.js does that, as with any other picture. */
const asItIs = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' } as const;
/**
 * Points that go to the graphics card at once, and how many times in each frame. All the ones of a frame together were
 * twenty milliseconds with the page stuck, and eighty on a slow phone.
 */
const strip = 330_000;
const stripsInAFrame = 3;
/** From this many points on, one frame is not enough for the ground and its like: they wait for `layDown`. */
const large = 2_000_000;
/** What each card already has. By day and by night a sign is the same picture. */
const laid = new WeakMap<WebGLRenderer, WeakSet<Texture['source']>>();

/**
 * A picture, already decoded. The usual loader leaves that for the moment when the card needs it, and the
 * ground is of twenty-two million points: the page stopped for a quarter of a second, just when the world
 * was opening. This way it is done aside, and what is large is handed over by `layDown`.
 */
export async function loadPicture(address: string): Promise<Texture> {
  if (typeof createImageBitmap === 'undefined') return new TextureLoader().loadAsync(address);
  const answer = await insist(() => fetch(address));
  if (!answer.ok) throw new Error(`${address} answered ${answer.status}`);
  const file = await answer.blob();
  try {
    // The card reads from the bottom up, and it cannot turn over what is already decoded
    const bitmap = await createImageBitmap(file, { ...asItIs, imageOrientation: 'flipY' });
    const picture = new Texture(bitmap);
    picture.flipY = false;
    picture.needsUpdate = true;
    if (bitmap.width * bitmap.height > large) picture.source.dataReady = false;
    return picture;
  } catch {
    // Some browsers do not know how to decode it aside
    return new TextureLoader().loadAsync(address);
  }
}

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

/** One of them, strip by strip. */
async function handOver(renderer: WebGLRenderer, picture: Texture, bitmap: ImageBitmap) {
  const { width, height } = bitmap;
  const high = Math.max(1, Math.floor(strip / width));
  const [wantsSmaller, place] = [picture.generateMipmaps, new Vector2()];
  // Room for all of it, and for its smaller copies
  picture.source.dataReady = false;
  renderer.initTexture(picture);
  picture.generateMipmaps = false;
  for (let row = 0; row < height; row += high) {
    const rows = Math.min(high, height - row);
    // eslint-disable-next-line no-await-in-loop -- a few in each frame, each one in its turn: that is the point
    const [part] = await Promise.all([
      createImageBitmap(bitmap, 0, row, width, rows, asItIs),
      (row / high) % stripsInAFrame === 0 ? nextFrame() : undefined,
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
}

/** What something wears: its picture, and the one of its lights at night. */
function picturesOf(whole: Object3D): ReadonlySet<Texture> {
  const pictures = new Set<Texture>();
  whole.traverse((one) => {
    if (!(one instanceof Mesh) || !(one.material instanceof MeshLambertMaterial)) return;
    const { map, emissiveMap } = one.material;
    for (const picture of [map, emissiveMap]) if (picture) pictures.add(picture);
  });
  return pictures;
}

/**
 * Takes to the card the pictures of something that is about to be seen, the large ones a few strips in each frame. The
 * ones that nobody takes go up in the middle of a drawing, and the page stops: the signs of a town are three million
 * points, and they come when somebody is already moving the map towards it.
 */
export async function layDown(renderer: WebGLRenderer, whole: Object3D): Promise<void> {
  const here = laid.get(renderer) ?? new WeakSet<Texture['source']>();
  laid.set(renderer, here);
  for (const picture of picturesOf(whole)) {
    if (here.has(picture.source)) continue;
    here.add(picture.source);
    const image: unknown = picture.image;
    /* eslint-disable no-await-in-loop -- both at once would be too much for a frame */
    if (
      typeof ImageBitmap !== 'undefined' &&
      image instanceof ImageBitmap &&
      image.width * image.height > strip
    )
      await handOver(renderer, picture, image);
    else {
      await nextTurn();
      renderer.initTexture(picture);
    }
    /* eslint-enable no-await-in-loop */
  }
}
