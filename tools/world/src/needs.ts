import { existsSync } from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '../../..');

/** Something of the world that another step leaves ready. */
interface Need {
  readonly file: string;
  /** How to have it. */
  readonly how: string;
}

/** What is not there, and what has to be done to have it. Null if nothing is missing. */
export function missing(
  asked: readonly Need[],
  isThere: (file: string) => boolean = existsSync,
): string | null {
  const found = new Map<string, string[]>();
  for (const { file, how } of asked) {
    if (isThere(file)) continue;
    const inside = path.relative(root, path.resolve(file));
    found.set(how, [...(found.get(how) ?? []), inside.startsWith('..') ? file : inside]);
  }
  if (found.size === 0) return null;
  return Array.from(found, ([how, files]) => `Not there: ${files.join(', ')}. ${how}`).join('\n');
}

/** Stops here, before anything is written, if something is missing. */
export function needs(...all: readonly Need[]): void {
  const said = missing(all);
  if (said === null) return;
  console.error(said);
  process.exit(1);
}
