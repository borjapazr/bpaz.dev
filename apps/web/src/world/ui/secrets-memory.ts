import { type SecretId, secretIds } from '@bpaz/contracts';
import { z } from 'zod';

const key = 'secrets';
/** One that is not on the map any more is forgotten, and the rest stay. */
const memorySchema = z
  .array(z.string())
  .transform((ids) => secretIds.filter((id) => ids.includes(id)));

const listeners = new Set<() => void>();
let found: readonly SecretId[] | null = null;

function remember(): readonly SecretId[] {
  try {
    return memorySchema.parse(JSON.parse(localStorage.getItem(key) ?? '[]'));
  } catch {
    return [];
  }
}

/** The secrets that this visitor has found. It never leaves the browser. */
export const secretsMemory = {
  read(): readonly SecretId[] {
    found ??= remember();
    return found;
  },
  /** Whether it is a new one. */
  add(id: SecretId): boolean {
    const before = this.read();
    if (before.includes(id)) return false;
    found = [...before, id];
    try {
      localStorage.setItem(key, JSON.stringify(found));
    } catch {
      // Then it is remembered until the page is closed
    }
    for (const listener of listeners) listener();
    return true;
  },
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
