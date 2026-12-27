import type { Document } from '@gltf-transform/core';
import { InstancedMesh } from '@gltf-transform/extensions';

/** Parts of each unit that are kept. A tree four millimetres away is the same tree. */
const fine: Readonly<Record<string, number>> = {
  TRANSLATION: 256,
  ROTATION: 128,
  SCALE: 512,
  _COLOR_0: 128,
};
/** Thousands of blades, and nobody looks at one. */
const coarse: typeof fine = { TRANSLATION: 64, ROTATION: 32, SCALE: 512, _COLOR_0: 32 };
const many = 2000;

const smallest = 0.005;

/** Neighbours in space become neighbours in the file: a curve that visits every corner of a square. */
function cornerOf(x: number, z: number): number {
  const square = 512;
  let code = 0;
  for (let size = square / 2, east = x + square / 2, south = z + square / 2; size >= 1; size /= 2) {
    const right = east >= size;
    const down = south >= size;
    code = code * 4 + Number(right) + 2 * Number(down);
    if (right) east -= size;
    if (down) south -= size;
  }
  return code;
}

/**
 * The last step, because packing the meshes moves their instances a little.
 *
 * Where each plant stands was more than half of what the plants weighed: numbers with seven
 * digits, that do not compress. Rounded, they do. What has shrunk to nothing goes away.
 */
export function roundInstances(document: Document): void {
  for (const node of document.getRoot().listNodes()) {
    const instances = node.getExtension<InstancedMesh>('EXT_mesh_gpu_instancing');
    const scales = instances?.getAttribute('SCALE');
    if (!instances || !scales) continue;
    const places = instances.getAttribute('TRANSLATION');
    const cornerAt = (index: number) => {
      const [x = 0, , z = 0] = places?.getElement(index, []) ?? [];
      return cornerOf(x, z);
    };
    const seen = Array.from({ length: scales.getCount() }, (_, index) => index)
      .filter((index) => Math.max(...scales.getElement(index, [])) > smallest)
      .toSorted((a, b) => cornerAt(a) - cornerAt(b));
    if (seen.length === 0) {
      node.dispose();
      continue;
    }
    for (const semantic of instances.listSemantics()) {
      const attribute = instances.getAttribute(semantic);
      const steps = (seen.length > many ? coarse : fine)[semantic];
      if (!attribute || !steps) continue;
      const values = seen.flatMap((index) =>
        attribute.getElement(index, []).map((value) => Math.round(value * steps) / steps),
      );
      // Two groups may share it, each in its own order
      instances.setAttribute(semantic, attribute.clone().setArray(new Float32Array(values)));
    }
  }
  dropForgotten(document);
}

/** The packer leaves behind the places it has moved, and they would travel for nobody. */
function dropForgotten(document: Document): void {
  const root = document.getRoot();
  const inUse = new Set(root.listNodes().flatMap((node) => node.listExtensions()));
  for (const extension of root.listExtensionsUsed()) {
    for (const property of extension.listProperties()) {
      if (property instanceof InstancedMesh && !inUse.has(property)) property.dispose();
    }
  }
  for (const accessor of root.listAccessors()) {
    if (accessor.listParents().every((parent) => parent === root)) accessor.dispose();
  }
}
