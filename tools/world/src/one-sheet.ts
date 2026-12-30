import { type Document, type Material, type Primitive, type Texture } from '@gltf-transform/core';
import type { Transform } from '@gltf-transform/extensions';
import { join } from '@gltf-transform/functions';
import sharp from 'sharp';

const sheetName = 'one-sheet';
export const isSheet = (picture: Texture | null | undefined): boolean =>
  picture?.getName() === sheetName;
/** Every other picture. A sheet has its size and its quality already. */
export const notASheet = new RegExp(`^(?!${sheetName})`);

/** What goes round each picture: from afar the card mixes what is together. */
const margin = 8;
/** What a sign that is read at night shines, against a window. It was a number of the website, for materials of its own. */
const signGlow = 0.42;

export interface Size {
  readonly width: number;
  readonly height: number;
}
export interface Spot extends Size {
  readonly x: number;
  readonly y: number;
}

/** Where each picture goes, in rows, the tallest first, and how big the sheet is. */
export function layOut(sizes: readonly Size[]): { readonly sheet: Size; readonly spots: Spot[] } {
  const area = sizes.reduce((sum, { width, height }) => sum + width * height, 0);
  const widest = Math.max(...sizes.map(({ width }) => width));
  const wide = Math.max(widest, Math.ceil(Math.sqrt(area * 1.1)));
  const spots: Spot[] = [];
  let [x, y, row, width] = [0, 0, 0, 0];
  const order = [...sizes.entries()].toSorted(
    ([one, a], [other, b]) => b.height - a.height || b.width - a.width || one - other,
  );
  for (const [index, size] of order) {
    if (x > 0 && x + size.width > wide) [x, y, row] = [0, y + row, 0];
    spots[index] = { x, y, ...size };
    x += size.width;
    row = Math.max(row, size.height);
    width = Math.max(width, x);
  }
  return { sheet: { width, height: y + row }, spots };
}

/** The whole times that a picture is seen on a part, and from where. A wall of bricks shows the same one again and again. */
export interface Cells {
  readonly left: number;
  readonly top: number;
  readonly across: number;
  readonly down: number;
}

/** Marks that end at a whole number, or a hair past it, do not need one more. */
const hair = 0.004;

export function cellsOf(marks: readonly (readonly [number, number])[]): Cells {
  const from = (axis: 0 | 1) => Math.floor(Math.min(...marks.map((mark) => mark[axis])) + hair);
  const to = (axis: 0 | 1) => Math.ceil(Math.max(...marks.map((mark) => mark[axis])) - hair);
  const [left, top] = [from(0), from(1)];
  return { left, top, across: Math.max(1, to(0) - left), down: Math.max(1, to(1) - top) };
}

/** What goes on a sheet: a part of the piece, with the pictures that it wears. */
interface Dressed {
  readonly primitive: Primitive;
  readonly material: Material;
  readonly picture: Texture;
  readonly glow: Texture | null;
  readonly cells: Cells;
}

const transformName = 'KHR_texture_transform';

/** Where each point is on its picture. A material may move its picture, turn it or make it bigger, and that counts. */
function marksOf(primitive: Primitive): [number, number][] {
  const marks = primitive.getAttribute('TEXCOORD_0');
  const moved = primitive
    .getMaterial()
    ?.getBaseColorTextureInfo()
    ?.getExtension<Transform>(transformName);
  const [[left, top], [wide, high]] = [moved?.getOffset() ?? [0, 0], moved?.getScale() ?? [1, 1]];
  const turn = moved?.getRotation() ?? 0;
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  return Array.from({ length: marks?.getCount() ?? 0 }, (_, index) => {
    const [u = 0, v = 0] = marks?.getElement(index, []) ?? [];
    return [left + u * wide * cos + v * high * sin, top - u * wide * sin + v * high * cos];
  });
}

function dressedOf(document: Document): Dressed[] {
  return document
    .getRoot()
    .listNodes()
    .filter((node) => !node.getExtension('EXT_mesh_gpu_instancing'))
    .flatMap((node) => node.getMesh()?.listPrimitives() ?? [])
    .flatMap((primitive) => {
      const material = primitive.getMaterial();
      const picture = material?.getBaseColorTexture();
      const marks = marksOf(primitive);
      // The colours of a palette are dots already, and they are all together. And stone is painted by the website
      const isOwn = /^(?:Palette|rock|old-)/.test(material?.getName() ?? '');
      if (!material || !picture || isOwn || marks.length === 0) return [];
      return [
        {
          primitive,
          material,
          picture,
          glow: material.getEmissiveTexture(),
          cells: cellsOf(marks),
        },
      ];
    });
}

/** How big a picture is on the sheet, each time that it is seen. Null when it has to go on its own. */
export type SizeOnSheet = (picture: Size, cells: Cells, isSheet: boolean) => Size | null;

/** A picture as it goes on the sheet, with the paint of its material and its own edges round it. */
async function printOf(
  picture: Texture,
  paint: readonly number[],
  { across, down }: Cells,
  { width, height }: Size,
): Promise<Buffer> {
  // A picture is kept as the eye sees it, and the paint of a material as light is: half of the light is not half as bright
  const [red = 1, green = 1, blue = 1] = paint.map((part) => part ** (1 / 2.2));
  const alpha = paint[3] ?? 1;
  // In two times: a picture with no colours has to have them before anybody paints it
  const plain = await sharp(picture.getImage() ?? undefined)
    .resize(width, height, { fit: 'fill' })
    .toColourspace('srgb')
    .ensureAlpha()
    .png({ palette: false })
    .toBuffer();
  const isWhite = paint.every((part) => part > 0.999);
  const once = isWhite
    ? plain
    : await sharp(plain).linear([red, green, blue, alpha], [0, 0, 0, 0]).png().toBuffer();
  const all =
    across * down === 1
      ? once
      : await sharp({
          create: {
            width: width * across,
            height: height * down,
            channels: 4,
            background: { r: 0, g: 0, b: 0, alpha: 0 },
          },
        })
          .composite([{ input: once, tile: true, gravity: 'northwest' }])
          .png()
          .toBuffer();
  return sharp(all)
    .extend({ top: margin, bottom: margin, left: margin, right: margin, extendWith: 'copy' })
    .png()
    .toBuffer();
}

/** Where a mark is among the times that its picture is seen, from 0 to 1. */
const inside = (mark: number, from: number, times: number) =>
  Math.min(1, Math.max(0, (mark - from) / times));

interface Printed extends Dressed {
  readonly once: Size;
}
const paperOf = ({ once, cells }: Printed): Size => ({
  width: once.width * cells.across + margin * 2,
  height: once.height * cells.down + margin * 2,
});

const white = [1, 1, 1, 1] as const;
const dark = [0, 0, 0, 1] as const;
const dim = [signGlow, signGlow, signGlow, 1] as const;

async function sheetOf(
  prints: readonly Printed[],
  spots: readonly Spot[],
  { width, height }: Size,
  quality: number,
  wear: (one: Printed) => readonly [Texture, readonly number[]],
): Promise<Uint8Array<ArrayBuffer>> {
  const layers = await Promise.all(
    prints.map(async (one, index) => {
      const { x, y } = spots[index] ?? { x: 0, y: 0 };
      return { input: await printOf(...wear(one), one.cells, one.once), left: x, top: y };
    }),
  );
  const image = await sharp({
    create: { width, height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .composite(layers)
    .webp({ quality, alphaQuality: 90, effort: 6 })
    .toBuffer();
  return new Uint8Array(image);
}

/** The same picture with the same paint goes once. Gives back which one each part wears. */
function sortOut(dressed: readonly Printed[]): {
  readonly kinds: Printed[];
  readonly of: number[];
} {
  const kinds: Printed[] = [];
  const isSame = (one: Printed, other: Printed) =>
    one.picture === other.picture &&
    one.glow === other.glow &&
    one.material.getBaseColorFactor().join() === other.material.getBaseColorFactor().join() &&
    Object.values(one.cells).join() === Object.values(other.cells).join();
  const of = dressed.map((one) => {
    const known = kinds.findIndex((other) => isSame(one, other));
    return known === -1 ? kinds.push(one) - 1 : known;
  });
  return { kinds, of };
}

/** Parts can only be one if they say the same things of each point: whoever had no colour is white. */
function whiten(document: Document, primitive: Primitive): void {
  const position = primitive.getAttribute('POSITION');
  if (!position || primitive.getAttribute('COLOR_0')) return;
  primitive.setAttribute(
    'COLOR_0',
    document
      .createAccessor()
      .setType('VEC4')
      .setNormalized(true)
      .setArray(new Uint8Array(position.getCount() * 4).fill(255))
      .setBuffer(position.getBuffer()),
  );
}

/**
 * Hangs the signs, the posters, the fronts and the floors of a town on one sheet. Each one had a picture of its own, so
 * each one was drawn apart, and it was two triangles: on a phone that costs the same as a cathedral.
 */
export async function hangOnOneSheet(
  document: Document,
  sizeOf: SizeOnSheet,
  quality = 80,
): Promise<void> {
  const dressed = await Promise.all(
    dressedOf(document).map(async (one) => {
      const { width, height } = await sharp(one.picture.getImage() ?? undefined).metadata();
      const once = sizeOf({ width, height }, one.cells, isSheet(one.picture));
      return once ? [{ ...one, once }] : [];
    }),
  );
  const ways = Map.groupBy(
    dressed.flat(),
    ({ material }) => `${material.getAlphaMode()} ${material.getDoubleSided()}`,
  );
  for (const together of ways.values()) {
    const { kinds, of } = sortOut(together);
    const [first] = kinds;
    if (!first || together.length < 2) continue;
    const { sheet, spots } = layOut(kinds.map(paperOf));
    // eslint-disable-next-line no-await-in-loop
    const [picture, glow] = await Promise.all([
      sheetOf(kinds, spots, sheet, quality, (one) => [
        one.picture,
        one.material.getBaseColorFactor(),
      ]),
      kinds.some((one) => one.glow)
        ? sheetOf(kinds, spots, sheet, quality, ({ picture: own, glow: light }) => {
            if (!light) return [own, dark];
            return light === own ? [own, dim] : [light, white];
          })
        : null,
    ]);
    const texture = (image: Uint8Array<ArrayBuffer>) =>
      document
        .createTexture(sheetName)
        .setURI(`${sheetName}.webp`)
        .setImage(image)
        .setMimeType('image/webp');
    const material = first.material
      .clone()
      .setName('sheet')
      .setBaseColorFactor([1, 1, 1, 1])
      .setBaseColorTexture(texture(picture))
      .setEmissiveTexture(glow ? texture(glow) : null)
      .setEmissiveFactor(glow ? [1, 1, 1] : [0, 0, 0]);
    // Each part has been put in its place on the sheet, with whatever its own material did to its picture
    for (const worn of [material.getBaseColorTextureInfo(), material.getEmissiveTextureInfo()]) {
      worn?.setExtension(transformName, null);
    }
    const isPainted = together.some(({ primitive }) => primitive.getAttribute('COLOR_0'));
    for (const [index, { primitive, cells }] of together.entries()) {
      const spot = spots[of[index] ?? 0];
      const marks = primitive.getAttribute('TEXCOORD_0');
      if (!spot || !marks) continue;
      const moved = marksOf(primitive).flatMap(([u, v]) => [
        (spot.x + margin + inside(u, cells.left, cells.across) * (spot.width - margin * 2)) /
          sheet.width,
        (spot.y + margin + inside(v, cells.top, cells.down) * (spot.height - margin * 2)) /
          sheet.height,
      ]);
      primitive
        .setAttribute(
          'TEXCOORD_0',
          document
            .createAccessor()
            .setType('VEC2')
            .setArray(new Float32Array(moved))
            .setBuffer(marks.getBuffer()),
        )
        .setMaterial(material);
      if (isPainted) whiten(document, primitive);
    }
  }
}

/**
 * What is painted with the palette is one thing too: some of it had the colour of each point and some had not, and some
 * is seen from both sides. A roof with no thickness looks the same with a side more.
 */
export function gatherPalette(document: Document): void {
  const painted = document
    .getRoot()
    .listNodes()
    .filter((node) => !node.getExtension('EXT_mesh_gpu_instancing'))
    .flatMap((node) => node.getMesh()?.listPrimitives() ?? [])
    .filter((primitive) => /^(?:Palette|paint)/.test(primitive.getMaterial()?.getName() ?? ''));
  const ways = Map.groupBy(painted, (primitive) => {
    const material = primitive.getMaterial();
    return [material?.getBaseColorTexture()?.getImage()?.length, material?.getAlphaMode()].join();
  });
  for (const together of ways.values()) {
    const both = together.find((primitive) => primitive.getMaterial()?.getDoubleSided());
    const material = (both ?? together[0])?.getMaterial();
    if (!material || together.length < 2) continue;
    const isPainted = together.some((primitive) => primitive.getAttribute('COLOR_0'));
    for (const primitive of together) {
      primitive.setMaterial(material);
      if (isPainted) whiten(document, primitive);
    }
  }
}

/** Once they wear the same, they are one. */
export const beOne = (document: Document): Promise<Document> =>
  document.transform(join({ keepNamed: false }));
