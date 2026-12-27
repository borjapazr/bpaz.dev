/**
 * Whether the world covers the drawing. The slices do not know each other: the world says it
 * here, and the drawing stops working for nothing.
 */
let covered = false;
const listeners = new Set<() => void>();

export const stageCover = {
  get isCovered(): boolean {
    return covered;
  },
  set(value: boolean): void {
    if (value === covered) return;
    covered = value;
    for (const listener of listeners) listener();
  },
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};
