import { decodeStrokes, type Strokes } from './domain/strokes.ts';

export async function loadStrokes(signal: AbortSignal): Promise<Strokes> {
  const response = await fetch('/blueprint/home.strokes', { signal });
  if (!response.ok || !response.body)
    throw new Error(`The drawing did not arrive: ${response.status}`);
  const plain = response.body.pipeThrough(new DecompressionStream('deflate-raw'));
  return decodeStrokes(new Uint8Array(await new Response(plain).arrayBuffer()));
}

/** The coloured world, from the same camera as the drawing. It can wait: the drawing goes first. */
export async function loadWorldPicture(signal: AbortSignal): Promise<ImageBitmap> {
  const response = await fetch('/blueprint/home-world.avif', { signal });
  if (!response.ok) throw new Error(`The picture did not arrive: ${response.status}`);
  return createImageBitmap(await response.blob());
}
