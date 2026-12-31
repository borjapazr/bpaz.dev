/** The keys that somebody has down, for whoever looks at them once in each drawing. */
export interface HeldKeys {
  readonly isAny: boolean;
  readonly has: (...names: readonly string[]) => boolean;
  press(key: string): void;
  release(key: string): void;
  /** They have been looked at. The ones that were already up go now. */
  read(): void;
  /** Somebody has gone somewhere else with the keyboard. */
  forget(): void;
}

/**
 * Where a drawing takes seconds, a key goes down and up between two of them, and for whoever only looks at what is down it
 * was never pressed. So each one stays until it has been looked at once.
 */
export function createHeldKeys(): HeldKeys {
  const down = new Set<string>();
  /** Up again, and nobody has seen them. */
  const missed = new Set<string>();
  return {
    get isAny() {
      return down.size > 0;
    },
    has: (...names) => names.some((name) => down.has(name)),
    press(key) {
      down.add(key.toLowerCase());
      missed.delete(key.toLowerCase());
    },
    release(key) {
      if (down.has(key.toLowerCase())) missed.add(key.toLowerCase());
    },
    read() {
      for (const key of missed) down.delete(key);
      missed.clear();
    },
    forget() {
      down.clear();
      missed.clear();
    },
  };
}
