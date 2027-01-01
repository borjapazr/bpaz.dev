import { readVersion } from '@bpaz/contracts';

let known: Promise<string | null> | null = null;

/** Once in each visit. If it does not come there is nothing to say, and nobody misses it. */
export function askVersion(): Promise<string | null> {
  known ??= fetch('/version.json', { priority: 'low' })
    .then(async (answer) => (answer.ok ? readVersion((await answer.json())?.version) : null))
    .catch(() => null);
  return known;
}
