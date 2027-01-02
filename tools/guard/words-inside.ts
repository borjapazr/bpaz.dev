/**
 * What can be read inside a file that is not text: the names of a model, and what a camera or a program
 * writes in a picture or in a sound. A private name travels there and nobody sees it in a diff.
 */

/** Where the first part of a model begins, and where it says how long it is. */
const model = { length: 12, start: 20 } as const;
/** From this many letters in a row on, somebody has written them. */
const phrase = /[\x20-\x7E]{6,}/g;

export const isBinary = (file: string): boolean =>
  /\.(?:png|jpe?g|webp|avif|gif|glb|mp3|mp4|webm|woff2?|ico|strokes|heights|bin|pdf)$/i.test(file);

/** The names and the texts of anything. The place of something in a list is a number, and not one of its words. */
function* wordsOf(one: unknown): Generator<string> {
  if (typeof one === 'string') yield one;
  if (typeof one !== 'object' || one === null) return;
  for (const [name, value] of Object.entries(one)) {
    if (!Array.isArray(one)) yield name;
    yield* wordsOf(value);
  }
}

/** Every name and every text of a model. Its numbers are left out: some of them look like a telephone. */
function wordsOfModel(content: Buffer): readonly string[] {
  const end = model.start + content.readUInt32LE(model.length);
  return [...wordsOf(JSON.parse(content.subarray(model.start, end).toString('utf8')))];
}

export function wordsInside(file: string, content: Buffer): readonly string[] {
  if (file.toLowerCase().endsWith('.glb')) return wordsOfModel(content);
  return content.toString('latin1').match(phrase) ?? [];
}
