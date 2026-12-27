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
