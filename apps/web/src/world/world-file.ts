import { insist } from './insist.ts';

/**
 * The address of a file of `public/world`. It says which version of the map it is of, so the browser keeps it
 * for ever and a second visit asks for nothing. See `build/version-of.ts`.
 */
export const worldFile = (name: string): string =>
  `/world/${name}?v=${import.meta.env['VITE_WORLD_VERSION']}`;

/** A list that goes with a model: where each cob of the field is, or the lights of a street. */
export async function readWorldList(name: string): Promise<unknown> {
  const answer = await insist(() => fetch(worldFile(name)));
  if (!answer.ok) throw new Error(`${name} answered ${answer.status}`);
  return answer.json();
}
