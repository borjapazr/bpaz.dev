import { type Document, type Mesh, type Node } from '@gltf-transform/core';
import { EXTMeshGPUInstancing } from '@gltf-transform/extensions';
import { dequantize, mergeDocuments, transformMesh } from '@gltf-transform/functions';

import { parked } from './amendments.ts';
import type { Ground } from './ground.ts';

/** Its wheels, over the gravel. */
const clearance = 0.03;

/** A colour of the web, in the light that a model counts with. */
const lightOf = (code: string) =>
  [1, 3, 5].map((start) => {
    const value = Number.parseInt(code.slice(start, start + 2), 16) / 255;
    return value <= 0.040_45 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });

function carOf(document: Document): { node: Node; mesh: Mesh } {
  const node = document
    .getRoot()
    .listNodes()
    .find((one) => one.getName() === 'move_car');
  const mesh = node?.getMesh();
  if (!node || !mesh) throw new Error('There is no car among the vehicles');
  return { node, mesh };
}

/** Leaves the same car in many places: the browser downloads one, and draws all of them at once. */
export async function parkCars(piece: Document, vehicles: Document, ground: Ground): Promise<void> {
  await vehicles.transform(dequantize());
  const { node: driver, mesh: own } = carOf(vehicles);
  transformMesh(own, driver.getWorldMatrix());
  for (const other of vehicles.getRoot().listNodes()) if (other !== driver) other.dispose();
  driver.setMatrix([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  mergeDocuments(piece, vehicles);
  const [scene, ...others] = piece.getRoot().listScenes();
  for (const other of others) other.dispose();
  const { node, mesh } = carOf(piece);
  node.setName('parked').setMesh(mesh);
  scene?.addChild(node);
  const [buffer, ...spare] = piece.getRoot().listBuffers();
  for (const accessor of piece.getRoot().listAccessors()) accessor.setBuffer(buffer ?? null);
  for (const one of spare) one.dispose();
  const give = (type: 'VEC3' | 'VEC4', values: readonly number[]) =>
    piece
      .createAccessor()
      .setType(type)
      .setArray(new Float32Array(values))
      .setBuffer(buffer ?? null);
  node.setExtension(
    'EXT_mesh_gpu_instancing',
    piece
      .createExtension(EXTMeshGPUInstancing)
      .createInstancedMesh()
      .setAttribute(
        'TRANSLATION',
        give(
          'VEC3',
          parked.flatMap(({ x, z }) => [x, (ground.at(x, z) ?? 0) + clearance, z]),
        ),
      )
      .setAttribute(
        'ROTATION',
        give(
          'VEC4',
          parked.flatMap(({ turn }) => [0, Math.sin(turn / 2), 0, Math.cos(turn / 2)]),
        ),
      )
      .setAttribute(
        'SCALE',
        give(
          'VEC3',
          parked.flatMap(() => [1, 1, 1]),
        ),
      )
      .setAttribute(
        '_COLOR_0',
        give(
          'VEC3',
          parked.flatMap(({ colour }) => lightOf(colour)),
        ),
      ),
  );
}
