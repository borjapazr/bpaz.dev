const key = 'sound';
const off = 'off';

/** On, unless this visitor has said no before. */
function remembered(): boolean {
  try {
    return localStorage.getItem(key) !== off;
  } catch {
    // Without memory it is as on the first day
    return true;
  }
}

function keep(isOn: boolean): void {
  try {
    if (isOn) localStorage.removeItem(key);
    else localStorage.setItem(key, off);
  } catch {
    // Then it lasts as long as the page
  }
}

let isOn: boolean | null = null;
const listeners = new Set<() => void>();

/**
 * The switch of the sound of the map. The button is in the bar of the top and the sound in the world,
 * which do not know each other. On at first, because half of the map is heard and not seen, and off for
 * ever for who turns it off.
 */
export const soundSwitch = {
  get isOn(): boolean {
    isOn ??= remembered();
    return isOn;
  },
  /** Who listens is told at once, inside the same press: browsers let a page sound only from one. */
  toggle(): void {
    isOn = !soundSwitch.isOn;
    keep(isOn);
    for (const listener of listeners) listener();
  },
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};
