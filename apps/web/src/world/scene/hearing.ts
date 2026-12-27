import type { Listener, SoundOfNow } from '../domain/soundscape.ts';
import type { Sound } from '../sound/create-sound.ts';

/** How often the sound asks where the visitor is, in milliseconds. An ear does not need more. */
const every = 100;

export interface Hearing {
  stop(): void;
}

/**
 * Turns the sound on. It has to be called inside a press, or the browser says no. The code of the
 * sound travels now, and only for whoever wants to hear it.
 */
export function startHearing(
  where: () => { readonly listener: Listener; readonly now: SoundOfNow },
): Hearing {
  const context = new AudioContext();
  void context.resume();
  let sound: Sound | null = null;
  let stopped = false;
  void (async () => {
    const { createSound } = await import('../sound/create-sound.ts');
    if (!stopped) sound = createSound(context);
  })();
  const timer = setInterval(() => {
    const { listener, now } = where();
    sound?.listen(listener, now);
  }, every);
  const rest = () => {
    void (document.hidden ? context.suspend() : context.resume());
  };
  document.addEventListener('visibilitychange', rest);
  return {
    stop() {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', rest);
      if (sound) sound.stop();
      else void context.close();
    },
  };
}
