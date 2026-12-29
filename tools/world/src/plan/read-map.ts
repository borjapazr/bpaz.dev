import path from 'node:path';

import { type Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, type InstancedMesh } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';

import { isFar } from '../far.ts';
import { root } from './lens.ts';
import { moved, type Vector } from './vector.ts';

/** What stands still on the map and is there all year round, by day and by night. */
const pieces = [
  'ground',
  'rivers',
  'beyond',
  'roads',
  'letters',
  'santiago',
  'ordes',
  'village',
  'stones',
  'ways',
  'nature',
  'arteixo',
  'cave',
  'details',
  'lighthouse',
  'antenna',
  'coruna',
  'vigo',
  'fiesta',
  'grelos',
  'lp45-lot',
] as const;

/** A mesh of the map, in its place. */
export interface Thing {
  readonly piece: string;
  readonly name: string;
  /** Which mesh of its piece it is, and which one of its copies. */
  readonly mesh: number;
  readonly copy: number;
  readonly material: string;
  readonly points: readonly Vector[];
  readonly triangles: readonly (readonly [number, number, number])[];
  /** The colour of each point, as a word: two faces with another colour have a line between them. */
  readonly colours: readonly string[];
}

export const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder });

/** The matrix of a copy: where it is, how it is turned and how big. */
function placeOf(copies: InstancedMesh, index: number): number[] {
  const read = (name: string, usual: number[]) =>
    copies.getAttribute(name)?.getElement(index, []) ?? usual;
  const [x = 0, y = 0, z = 0] = read('TRANSLATION', [0, 0, 0]);
  const [i = 0, j = 0, k = 0, w = 1] = read('ROTATION', [0, 0, 0, 1]);
  const [wide = 1, high = 1, deep = 1] = read('SCALE', [1, 1, 1]);
  return [
    (1 - 2 * (j * j + k * k)) * wide,
    2 * (i * j + k * w) * wide,
    2 * (i * k - j * w) * wide,
    0,
    2 * (i * j - k * w) * high,
    (1 - 2 * (i * i + k * k)) * high,
    2 * (j * k + i * w) * high,
    0,
    2 * (i * k + j * w) * deep,
    2 * (j * k - i * w) * deep,
    (1 - 2 * (i * i + j * j)) * deep,
    0,
    x,
    y,
    z,
    1,
  ];
}

export function thingsIn(
  document: Document,
  piece: string,
  wants: (name: string) => boolean,
): Thing[] {
  return document
    .getRoot()
    .listNodes()
    .flatMap((node, mesh): Thing[] => {
      const name = node.getName();
      if (!wants(name)) return [];
      const copies = node.getExtension<InstancedMesh>('EXT_mesh_gpu_instancing');
      const many = copies?.listAttributes()[0]?.getCount() ?? 1;
      const inside = node.getWorldMatrix();
      return (node.getMesh()?.listPrimitives() ?? []).flatMap((primitive) => {
        if (isFar(primitive)) return [];
        const material = primitive.getMaterial()?.getName() ?? '';
        const position = primitive.getAttribute('POSITION');
        const indices = primitive.getIndices();
        // What is lit at night is the body of a tower, and a flat one is a sign
        if (!position || !indices || (material === 'night' && indices.getCount() <= 6)) return [];
        const paint = primitive.getAttribute('COLOR_0');
        const palette = material.startsWith('Palette')
          ? primitive.getAttribute('TEXCOORD_0')
          : null;
        const each = Array.from({ length: position.getCount() }, (_, index) => index);
        const colours = each.map((index) =>
          [...(palette?.getElement(index, []) ?? []), ...(paint?.getElement(index, []) ?? [])]
            .map((value) => Math.round(value * 24))
            .join(),
        );
        const own = each.map((index): Vector => {
          const [x = 0, y = 0, z = 0] = position.getElement(index, []);
          return [x, y, z];
        });
        const triangles = Array.from(
          { length: indices.getCount() / 3 },
          (_, index) =>
            [
              indices.getScalar(index * 3),
              indices.getScalar(index * 3 + 1),
              indices.getScalar(index * 3 + 2),
            ] as const,
        );
        return Array.from({ length: many }, (_, copy): Thing => {
          const place = copies ? placeOf(copies, copy) : null;
          // A copy is placed inside its node
          const points = own.map((point) => moved(inside, place ? moved(place, point) : point));
          return { piece, name, mesh, copy, material, points, triangles, colours };
        });
      });
    });
}

/** Everything that stands still. What moves is called `move_…`, and it is not where its file says. */
export async function readMap(): Promise<Thing[]> {
  await MeshoptDecoder.ready;
  const read = pieces.map(async (piece) => {
    const document = await io.read(path.join(root, 'apps/web/public/world', `${piece}.glb`));
    return thingsIn(document, piece, (name) => !name.startsWith('move_'));
  });
  return (await Promise.all(read)).flat();
}
