import type { SpotId } from '@bpaz/contracts';

import { planFile } from '../shared/stage/plan-file.ts';
import type { SheetName } from './domain/sheet.ts';
import { decodeStrokes, type Strokes } from './domain/strokes.ts';

export async function loadStrokes(name: SheetName | 'sea', signal: AbortSignal): Promise<Strokes> {
  const response = await fetch(planFile(`${name}.strokes`), { signal });
  if (!response.ok || !response.body)
    throw new Error(`The drawing did not arrive: ${response.status}`);
  const plain = response.body.pipeThrough(new DecompressionStream('deflate-raw'));
  return decodeStrokes(new Uint8Array(await new Response(plain).arrayBuffer()));
}

/** The coloured world, from the same camera as the drawing. It can wait: the drawing goes first. */
export function loadWorldPicture(name: SheetName, signal: AbortSignal): Promise<ImageBitmap> {
  return loadPicture(planFile(`${name}-world.avif`), signal);
}

/** Every one is taken in two sizes, and the big one is only for a screen that shows the difference. */
export function loadCloseUp(id: SpotId, isBig: boolean, signal: AbortSignal): Promise<ImageBitmap> {
  return loadPicture(planFile(`close-ups/${id}${isBig ? '-big' : ''}.avif`), signal);
}

export function loadTile(id: string, signal: AbortSignal): Promise<ImageBitmap> {
  return loadPicture(planFile(`tiles/${id}.avif`), signal);
}

async function loadPicture(address: string, signal: AbortSignal): Promise<ImageBitmap> {
  const response = await fetch(address, { signal });
  if (!response.ok) throw new Error(`The picture did not arrive: ${response.status}`);
  return createImageBitmap(await response.blob());
}
