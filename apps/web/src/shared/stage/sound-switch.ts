let isOn = false;
const listeners = new Set<() => void>();

/**
 * The switch of the sound of the map. The button is in the bar of the top and the sound in the world,
 * which do not know each other. Always off at first: nobody likes a page that starts speaking.
 */
export const soundSwitch = {
  get isOn(): boolean {
    return isOn;
  },
  /** Who listens is told at once, inside the same press: browsers let a page sound only from one. */
  toggle(): void {
    isOn = !isOn;
    for (const listener of listeners) listener();
  },
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
