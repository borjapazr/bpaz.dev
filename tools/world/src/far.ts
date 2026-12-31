import type { Document, Node, Primitive } from '@gltf-transform/core';
import { compactPrimitive } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';

/**
 * Of what repeats there are two shapes in the same mesh: the one with all its leaves, and the one that is seen
 * from afar. They go together so that both are packed in the same way and stand on the same places. The website
 * draws one or the other: `apps/web/src/world/scene/land/many.ts`.
 */
export const isFar = (primitive: Primitive): boolean => primitive.getExtras()['far'] === true;

/** Another shape for the same copies, with the material of the first one. */
export function addFar(
  document: Document,
  node: Node,
  near: Primitive,
  shape: Primitive = document.createPrimitive(),
): Primitive {
  const position = shape.getAttribute('POSITION');
  if (position && near.getAttribute('COLOR_0') && !shape.getAttribute('COLOR_0')) {
    // With no colours of its own the card would need another program for it
    shape.setAttribute(
      'COLOR_0',
      document
        .createAccessor()
        .setType('VEC3')
        .setArray(new Float32Array(position.getCount() * 3).fill(0.8))
        .setBuffer(position.getBuffer()),
    );
  }
  shape.setMaterial(near.getMaterial()).setExtras({ far: true });
  node.getMesh()?.addPrimitive(shape);
  return shape;
}

/**
 * What is left of a shape that nobody has modelled from afar: a few of its own faces, the ones that keep how it
 * looks as a whole. What is made of loose leaves cannot lose them one by one.
 */
export function addRoughly(document: Document, node: Node, near: Primitive, part: number): void {
  const shape = near.clone();
  const [position, indices] = [shape.getAttribute('POSITION'), shape.getIndices()];
  if (!position || !indices) return;
  const points = new Float32Array(
    Array.from({ length: position.getCount() }, (_, index) =>
      position.getElement(index, []),
    ).flat(),
  );
  const wanted = Math.round((indices.getCount() * part) / 3) * 3;
  const [order] = MeshoptSimplifier.simplifySloppy(
    new Uint32Array(indices.getArray() ?? []),
    points,
    3,
    null,
    wanted,
    1,
  );
  shape.setIndices(
    document
      .createAccessor()
      .setType('SCALAR')
      .setArray(new Uint16Array(order))
      .setBuffer(position.getBuffer()),
  );
  addFar(document, node, near, shape);
  compactPrimitive(shape);
}

/** Only what is seen from near: for who draws the map once and well, as Blender does. */
export function leaveNear(document: Document): void {
  for (const mesh of document.getRoot().listMeshes()) {
    for (const primitive of mesh.listPrimitives())
      if (isFar(primitive)) mesh.removePrimitive(primitive);
  }
}
