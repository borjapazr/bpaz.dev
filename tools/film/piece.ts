/**
 * The piece of music, by whole bars at 120 beats a minute: the same grid as the cuts of the film. `music.ts` asks for it
 * like this, and `arrange-music.ts` knows where to find each part.
 */
const lengths = [
  ['intro', 8],
  ['verse', 16],
  ['quiet', 8],
  ['build', 8],
  ['chorus', 16],
  ['finale', 10],
] as const;
export type PartName = (typeof lengths)[number][0];

export interface Part {
  readonly name: PartName;
  readonly from: number;
  readonly to: number;
}

let end = 0;
export const parts: readonly Part[] = lengths.map(([name, seconds]) => {
  const from = end;
  end += seconds;
  return { name, from, to: end };
});

export function partOf(name: PartName): Part {
  const found = parts.find((part) => part.name === name);
  if (!found) throw new Error(`The piece has no ${name}`);
  return found;
}
