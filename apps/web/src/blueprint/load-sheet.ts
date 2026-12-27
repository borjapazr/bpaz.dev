import type { SpotId } from '@bpaz/contracts';

import type { SheetName } from './domain/sheet.ts';
import { decodeStrokes, type Strokes } from './domain/strokes.ts';

export async function loadStrokes(name: SheetName, signal: AbortSignal): Promise<Strokes> {
  const response = await fetch(`/blueprint/${name}.strokes`, { signal });
  if (!response.ok || !response.body)
    throw new Error(`The drawing did not arrive: ${response.status}`);
  const plain = response.body.pipeThrough(new DecompressionStream('deflate-raw'));
  return decodeStrokes(new Uint8Array(await new Response(plain).arrayBuffer()));
}

/** The coloured world, from the same camera as the drawing. It can wait: the drawing goes first. */
export function loadWorldPicture(name: SheetName, signal: AbortSignal): Promise<ImageBitmap> {
  return loadPicture(`/blueprint/${name}-world.avif`, signal);
}

export function loadCloseUp(id: SpotId, signal: AbortSignal): Promise<ImageBitmap> {
  return loadPicture(`/blueprint/close-ups/${id}.avif`, signal);
}

async function loadPicture(address: string, signal: AbortSignal): Promise<ImageBitmap> {
  const response = await fetch(address, { signal });
  if (!response.ok) throw new Error(`The picture did not arrive: ${response.status}`);
  return createImageBitmap(await response.blob());
}
