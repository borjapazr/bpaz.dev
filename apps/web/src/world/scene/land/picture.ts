import {
  type Object3D,
  Mesh,
  MeshLambertMaterial,
  Texture,
  TextureLoader,
  Vector2,
  type WebGLRenderer,
} from 'three';

import { insist } from '../../insist.ts';
import { nextTurn } from '../turns.ts';
import { openAside } from './open-aside.ts';

/** Of a picture of the map. Letters are stretched on their signs, and most are seen from one side. */
export const sharpness = 8;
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
/** And from this many on it is the sheet with all the signs of a town, and not the bark of a tree. */
const sheet = 700_000;
/** What of three.js knows how to take a picture to the card. */
type Carrier = Pick<WebGLRenderer, 'initTexture' | 'copyTextureToTexture'>;
/** What each card already has. By day and by night a sign is the same picture. */
const laid = new WeakMap<Carrier, WeakSet<Texture['source']>>();

/** The same picture, for one material or for more. */
type Alike = readonly [Texture, ...Texture[]];

const isOpen = (image: unknown): image is ImageBitmap =>
  typeof ImageBitmap !== 'undefined' && image instanceof ImageBitmap;

/** A picture that comes already open. If it is large, it waits for `layDown`. */
function textureOf(bitmap: ImageBitmap): Texture {
  const picture = new Texture(bitmap);
  picture.flipY = false;
  picture.needsUpdate = true;
  if (bitmap.width * bitmap.height > large) picture.source.dataReady = false;
  return picture;
}

/**
 * A picture, already decoded. The usual loader leaves that for the moment when the card needs it, and the
 * ground is of twenty-two million points: the page stopped for a quarter of a second, just when the world
 * was opening. This way it is done aside, and what is large is handed over by `layDown`.
 */
export async function loadPicture(address: string, isHalved = false): Promise<Texture> {
  if (typeof createImageBitmap === 'undefined') return new TextureLoader().loadAsync(address);
  const answer = await insist(() => fetch(address));
  if (!answer.ok) throw new Error(`${address} answered ${answer.status}`);
  const file = await answer.blob();
  try {
    // The card reads from the bottom up, and it cannot turn over what is already decoded
    const picture = await openAside({ file, how: { ...asItIs, imageOrientation: 'flipY' } });
    return textureOf(isHalved ? await halve(picture) : picture);
  } catch {
    // Some browsers do not know how to decode it aside
    return new TextureLoader().loadAsync(address);
  }
}

/** The same picture with half of its points on each side, that takes a quarter of the room. The other one goes. */
async function halve(whole: ImageBitmap): Promise<ImageBitmap> {
  try {
    const half = await createImageBitmap(whole, {
      ...asItIs,
      resizeWidth: Math.max(1, Math.round(whole.width / 2)),
      resizeHeight: Math.max(1, Math.round(whole.height / 2)),
      resizeQuality: 'high',
    });
    whole.close();
    return half;
  } catch {
    // Without room to make a small one, the big one is what there is
    return whole;
  }
}

/** One that came closed inside of a model. A phone with no room says no, and a moment later it may say yes. */
export async function openPicture(file: Blob, isHalved: boolean): Promise<Texture> {
  const whole = await insist(() => createImageBitmap(file, asItIs));
  return textureOf(isHalved ? await halve(whole) : whole);
}

/**
 * The sheets of a town, for a phone. A sign is five hundred points wide, and there nobody sees it as wide as half of that
 * without having their nose on it.
 */
export async function halvePictures(whole: Object3D): Promise<void> {
  await Promise.all(
    picturesOf(whole).map(async ([{ source }]) => {
      const image: unknown = source.data;
      if (isOpen(image) && image.width * image.height > sheet) source.data = await halve(image);
    }),
  );
}

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

/** One of them, strip by strip. */
async function inStrips(
  renderer: Carrier,
  picture: Texture,
  bitmap: ImageBitmap,
  isOver: () => boolean,
): Promise<void> {
  const { width, height } = bitmap;
  const high = Math.max(1, Math.floor(strip / width));
  const place = new Vector2();
  // Room for all of it, and for its smaller copies, that are not made of nothing: they are for the end
  picture.source.dataReady = false;
  picture.mipmapsAutoUpdate = false;
  renderer.initTexture(picture);
  for (let row = 0; row < height; row += high) {
    const rows = Math.min(high, height - row);
    // eslint-disable-next-line no-await-in-loop -- a few in each frame, each one in its turn: that is the point
    const [part] = await Promise.all([
      // Firefox takes to the card the first strip again and again, unless each one is told its own size
      createImageBitmap(bitmap, 0, row, width, rows, {
        ...asItIs,
        resizeWidth: width,
        resizeHeight: rows,
      }),
      (row / high) % stripsInAFrame === 0 ? nextFrame() : undefined,
    ]);
    // What waits for a frame wakes up inside of it, with everybody else
    // eslint-disable-next-line no-await-in-loop
    await nextTurn();
    if (isOver()) {
      part.close();
      return;
    }
    const piece = new Texture(part);
    piece.flipY = false;
    piece.colorSpace = picture.colorSpace;
    // The smaller copies are made once, with the last one
    picture.mipmapsAutoUpdate = row + rows >= height;
    renderer.copyTextureToTexture(piece, picture, null, place.set(0, row));
    piece.dispose();
    part.close();
  }
  picture.source.dataReady = true;
}

/** All of it at once. The page stops for a moment, and it is better than a wall that stays black. */
function inOnePiece(renderer: Carrier, picture: Texture): void {
  picture.source.dataReady = true;
  picture.mipmapsAutoUpdate = true;
  picture.needsUpdate = true;
  renderer.initTexture(picture);
}

/**
 * Takes a picture to the card, and lets go of it here. Nobody asks for it again, and a phone keeps each open picture in
 * the same room as its card, which is not big: the ones of the map took as much as the card, until the phone took all of
 * it away.
 */
export async function handOver(
  renderer: Carrier,
  [first, ...others]: Alike,
  isOver: () => boolean,
): Promise<void> {
  const image: unknown = first.image;
  // It was still being opened when the visit ended, and its card takes nothing else
  if (isOver()) {
    if (isOpen(image)) image.close();
    return;
  }
  if (isOpen(image) && image.width * image.height > strip) {
    try {
      await inStrips(renderer, first, image, isOver);
    } catch {
      // A phone may not have room left to cut it
      if (!isOver()) inOnePiece(renderer, first);
    }
  } else {
    await nextTurn();
    if (!isOver()) renderer.initTexture(first);
  }
  // Asked for in the same way they share the room of the first one, and in another way each one needs its own
  if (!isOver()) for (const other of others) renderer.initTexture(other);
  if (isOpen(image)) image.close();
}

/** What something wears: its picture, and the one of its lights at night. The ones that are the same go together. */
export function picturesOf(whole: Object3D): readonly Alike[] {
  const pictures = new Map<Texture['source'], [Texture, ...Texture[]]>();
  whole.traverse((one) => {
    if (!(one instanceof Mesh) || !(one.material instanceof MeshLambertMaterial)) return;
    const { map, emissiveMap } = one.material;
    for (const picture of [map, emissiveMap]) {
      if (!picture) continue;
      const alike = pictures.get(picture.source);
      if (!alike) pictures.set(picture.source, [picture]);
      else if (!alike.includes(picture)) alike.push(picture);
    }
  });
  return [...pictures.values()];
}

/** Lets go of the pictures of something that nobody is going to see. Until somebody closes them they take as much as on a card. */
export function closePictures(whole: Object3D): void {
  for (const [{ source }] of picturesOf(whole)) {
    const image: unknown = source.data;
    if (isOpen(image)) image.close();
  }
}

/**
 * Takes to the card the pictures of something that is about to be seen, the large ones a few strips in each frame. The
 * ones that nobody takes go up in the middle of a drawing, and the page stops: the signs of a town are three million
 * points, and they come when somebody is already moving the map towards it.
 */
export async function layDown(
  renderer: Carrier,
  whole: Object3D,
  isOver: () => boolean,
): Promise<void> {
  const here = laid.get(renderer) ?? new WeakSet<Texture['source']>();
  laid.set(renderer, here);
  for (const alike of picturesOf(whole)) {
    const [{ source }] = alike;
    if (isOver()) return;
    if (here.has(source)) continue;
    here.add(source);
    try {
      // eslint-disable-next-line no-await-in-loop -- both at once would be too much for a frame
      await handOver(renderer, alike, isOver);
    } catch (error) {
      // One that cannot be taken there does not stop the others, nor the map
      if (!isOver()) console.warn('A picture is missing', error);
    }
  }
}
