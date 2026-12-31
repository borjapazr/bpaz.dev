import { soundSwitch } from './sound-switch.ts';

let context: AudioContext | null = null;

/**
 * What the sound of the map is heard with. An iPhone only lets a page sound from inside of a press, and the press
 * that opens the map is over long before the map arrives: it has to be kept from then.
 */
export const ear = {
  /** Only inside of a press, or once somebody has pressed something: before that a browser complains. */
  open(): AudioContext {
    if (!context || context.state === 'closed') context = new AudioContext();
    void context.resume();
    return context;
  },
  /** Whoever had it closes it, little by little. The next visit to the map needs another one. */
  forget(): void {
    context = null;
  },
  /** They have left before the map had anything to say. Nobody else is going to close it. */
  close(): void {
    const unused = context;
    context = null;
    if (unused && unused.state !== 'closed') void unused.close();
  },
};

/** The map opens from many places: its button, a card, a word of an article. All of them are links to it. */
const isWayIn = (target: EventTarget | null) =>
  target instanceof Element && target.closest('a[href*="/world"]') !== null;

const listen = ({ target }: MouseEvent) => {
  if (soundSwitch.isOn && isWayIn(target)) ear.open();
};

/** Gets the ear ready with the press that goes into the map. Returns how to stop listening. */
export function listenOnTheWayIn(): () => void {
  document.addEventListener('click', listen, { capture: true });
  return () => {
    document.removeEventListener('click', listen, { capture: true });
  };
}
