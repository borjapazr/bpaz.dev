import type { Accessor, Document, Material, Node, Primitive } from '@gltf-transform/core';
import type { InstancedMesh } from '@gltf-transform/extensions';

/** What the light of Blender leaves on each point. It has a grain that is never the same twice. */
const light = '_LIGHT';
/** Less than this nobody sees: half a centimetre, on a map where somebody is as tall as one. */
const near = 0.004;
/** And this is the least that is seen of a colour, or of the place of a picture. */
const faint = 0.03;

/** Points that wear the same: where each one is, and its colour and the rest of what is known of it. */
interface Part {
  faces: number;
  readonly places: number[];
  readonly looks: number[][];
}

const markOf = (bytes: Uint8Array | null | undefined): number =>
  bytes?.reduce((sum, byte) => (sum * 31 + byte) % 2_147_483_629, 7) ?? 0;

/** What everything that is painted with it has: two parts that do not share it are never the same. */
function wornBy(node: Node, material: Material | null): string {
  const pictures = [material?.getBaseColorTexture(), material?.getEmissiveTexture()];
  const colours = [material?.getBaseColorFactor(), material?.getEmissiveFactor()];
  return JSON.stringify([
    node.getName(),
    material?.getName(),
    pictures.map((picture) => markOf(picture?.getImage())),
    colours.map((colour) => colour?.map((value) => value.toFixed(3))),
  ]);
}

function toMap(matrix: readonly number[], [x = 0, y = 0, z = 0]: readonly number[]): number[] {
  const m = (index: number) => matrix[index] ?? 0;
  return [0, 1, 2].map((row) => m(row) * x + m(row + 4) * y + m(row + 8) * z + m(row + 12));
}

type Named = readonly (readonly [name: string, values: Accessor])[];

function addPoints(part: Part, where: string, named: Named, matrix: readonly number[]): void {
  const place = named.find(([name]) => name === where)?.[1];
  // A normal is of its corner: if the corner is there, it is there too
  const others = named
    .filter(([name]) => ![where, 'NORMAL', 'TANGENT', light].includes(name))
    .toSorted(([one], [other]) => one.localeCompare(other));
  for (let index = 0; index < (place?.getCount() ?? 0); index++) {
    part.places.push(...toMap(matrix, place?.getElement(index, []) ?? []));
    part.looks.push(others.flatMap(([, values]) => values.getElement(index, [])));
  }
}

const namedOf = (one: Primitive | InstancedMesh): Named =>
  one.listSemantics().flatMap((name) => {
    const values = one.getAttribute(name);
    return values ? [[name, values] as const] : [];
  });

function partsOf(document: Document): ReadonlyMap<string, Part> {
  const parts = new Map<string, Part>();
  const partOf = (key: string): Part => {
    const known = parts.get(key) ?? { faces: 0, places: [], looks: [] };
    parts.set(key, known);
    return known;
  };
  for (const node of document.getRoot().listNodes()) {
    const matrix = node.getWorldMatrix();
    const copies = node.getExtension<InstancedMesh>('EXT_mesh_gpu_instancing');
    for (const primitive of node.getMesh()?.listPrimitives() ?? []) {
      const worn = wornBy(node, primitive.getMaterial());
      const part = partOf(worn);
      const named = namedOf(primitive);
      addPoints(part, 'POSITION', named, matrix);
      part.faces += (primitive.getIndices()?.getCount() ?? named[0]?.[1].getCount() ?? 0) / 3;
      if (copies) addPoints(partOf(`${worn} copies`), 'TRANSLATION', namedOf(copies), matrix);
    }
  }
  return parts;
}

/** The number of a room as big as what nobody sees. Two of them may share it: whoever looks there measures. */
const roomAt = (x: number, y: number, z: number): number =>
  // oxlint-disable-next-line no-bitwise -- it is how three numbers are made one in a blink, and there are millions
  Math.imul(x, 73_856_093) ^ Math.imul(y, 19_349_663) ^ Math.imul(z, 83_492_791);
const stepOf = (value = 0): number => Math.floor(value / near);

function roomsOf({ places }: Part): ReadonlyMap<number, readonly number[]> {
  const rooms = new Map<number, number[]>();
  for (let at = 0; at < places.length; at += 3) {
    const room = roomAt(stepOf(places[at]), stepOf(places[at + 1]), stepOf(places[at + 2]));
    const here = rooms.get(room);
    if (here) here.push(at / 3);
    else rooms.set(room, [at / 3]);
  }
  return rooms;
}

const steps = [0, -1, 1];
const around = steps.flatMap((x) => steps.flatMap((y) => steps.map((z) => [x, y, z] as const)));

/** Whether each point of one is in the other, in its place and painted as it was. */
function isIn(one: Part, other: Part): boolean {
  const rooms = roomsOf(other);
  const isThere = (index: number, looks: readonly number[], found: number): boolean => {
    for (let axis = 0; axis < 3; axis++) {
      const away = (one.places[index * 3 + axis] ?? 0) - (other.places[found * 3 + axis] ?? 0);
      if (Math.abs(away) >= near) return false;
    }
    const theirs = other.looks[found] ?? [];
    return looks.every((value, which) => Math.abs(value - (theirs[which] ?? 9)) < faint);
  };
  return one.looks.every((looks, index) => {
    const [x, y, z] = [0, 1, 2].map((axis) => stepOf(one.places[index * 3 + axis]));
    return around.some(([aside, up, along]) =>
      rooms
        .get(roomAt((x ?? 0) + aside, (y ?? 0) + up, (z ?? 0) + along))
        ?.some((found) => isThere(index, looks, found)),
    );
  });
}

/**
 * Whether two pieces look the same: with the same faces, each of their points in its place and with its colour, and the
 * same pictures. Their light is left out, and so is the order of everything, that Blender gives by chance.
 */
export function looksLike(one: Document, other: Document): boolean {
  const [mine, yours] = [partsOf(one), partsOf(other)];
  if (mine.size !== yours.size) return false;
  return [...mine].every(([worn, part]) => {
    const match = yours.get(worn);
    return match?.faces === part.faces && isIn(part, match) && isIn(match, part);
  });
}

export interface Picture {
  readonly data: Uint8Array;
  readonly width: number;
  readonly height: number;
}

/** In squares of so many dots: the grain of a bake is lost in them, and the shadow of something new is not. */
const square = 24;

/** How far apart two pictures are where they are least alike, from 0 to 255. Of another size, all of it. */
export function farthest(one: Picture, other: Picture): number {
  if (one.width !== other.width || one.height !== other.height) return 255;
  const channels = one.data.length / (one.width * one.height);
  let most = 0;
  for (let top = 0; top < one.height; top += square)
    for (let left = 0; left < one.width; left += square) {
      const down = Math.min(one.height, top + square);
      const right = Math.min(one.width, left + square);
      let sum = 0;
      for (let y = top; y < down; y++) {
        const end = (y * one.width + right) * channels;
        for (let at = (y * one.width + left) * channels; at < end; at++)
          sum += (one.data[at] ?? 0) - (other.data[at] ?? 0);
      }
      most = Math.max(most, Math.abs(sum) / ((down - top) * (right - left) * channels));
    }
  return most;
}
