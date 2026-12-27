import { useSyncExternalStore } from 'react';
import { z } from 'zod';

/** A list of what this visitor has seen or found. It never leaves the browser. */
export interface Memory<Id extends string> {
  read(): readonly Id[];
  /** Whether it is a new one. */
  add(id: Id): boolean;
  subscribe(listener: () => void): () => void;
}

/** What is not known any more is forgotten, and the rest stays. */
export function createMemory<Id extends string>(key: string, known: readonly Id[]): Memory<Id> {
  const memorySchema = z
    .array(z.string())
    .transform((ids) => known.filter((id) => ids.includes(id)));
  const listeners = new Set<() => void>();
  let kept: readonly Id[] | null = null;

  function remember(): readonly Id[] {
    try {
      return memorySchema.parse(JSON.parse(localStorage.getItem(key) ?? '[]'));
    } catch {
      return [];
    }
  }
  const read = () => {
    kept ??= remember();
    return kept;
  };

  return {
    read,
    add(id) {
      const before = read();
      if (before.includes(id)) return false;
      kept = [...before, id];
      try {
        localStorage.setItem(key, JSON.stringify(kept));
      } catch {
        // Then it is remembered until the page is closed
      }
      for (const listener of listeners) listener();
      return true;
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

const nothing: readonly never[] = [];

/** What is in a memory now. Empty while the page has not woken up: the server knows nobody. */
export function useMemory<Id extends string>(memory: Memory<Id>): readonly Id[] {
  return useSyncExternalStore(
    (listener) => memory.subscribe(listener),
    () => memory.read(),
    () => nothing,
  );
}
