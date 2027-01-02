import type { Document } from '@gltf-transform/core';
import { mergeDocuments } from '@gltf-transform/functions';

/**
 * Puts a piece modelled here inside one of the sketch. It is in the coordinates of the map, and from now on
 * it is a part of that layer: it arrives, is lit and is packed with it.
 */
export function bringPiece(document: Document, piece: Document): void {
  mergeDocuments(document, piece);
  const [scene, ...others] = document.getRoot().listScenes();
  for (const other of others) {
    for (const node of other.listChildren()) scene?.addChild(node);
    other.dispose();
  }
  const [buffer, ...spare] = document.getRoot().listBuffers();
  for (const accessor of document.getRoot().listAccessors()) accessor.setBuffer(buffer ?? null);
  for (const one of spare) one.dispose();
}

/**
 * Writes its colours as the sketch does, three numbers for each point: only what is written in the same way is joined, and
 * what is not joined is one more thing to draw.
 */
export function paintAsTheSketch(piece: Document): Document {
  for (const mesh of piece.getRoot().listMeshes()) {
    for (const primitive of mesh.listPrimitives()) {
      const colour = primitive.getAttribute('COLOR_0');
      if (!colour) continue;
      const three = Array.from({ length: colour.getCount() }, (_, index) =>
        colour.getElement(index, []).slice(0, 3),
      );
      colour.setNormalized(false).setType('VEC3').setArray(new Float32Array(three.flat()));
    }
  }
  return piece;
}
