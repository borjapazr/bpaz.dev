/**
 * Somebody presses the section of the bar where they already are. The address does not change, but on the
 * map they may have gone far from it: it is asking to be taken back.
 */
const listeners = new Set<() => void>();

export const again = {
  ask(): void {
    for (const listener of listeners) listener();
  },
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
