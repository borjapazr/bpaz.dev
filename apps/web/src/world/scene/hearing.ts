import type { Point3 } from '../domain/camera.ts';
import { hearOnce, type Listener, type SoundOfNow } from '../domain/soundscape.ts';
import type { Sound } from '../sound/create-sound.ts';

/** How often the sound asks where the visitor is, in milliseconds. An ear does not need more. */
const every = 100;

/** From how far a stone that falls can be heard, in metres. */
const blowReach = 130;

export interface Hearing {
  dropStone(at: Point3, strength: number): void;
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
    dropStone(at, strength) {
      sound?.dropStone(hearOnce(where().listener, at, blowReach), strength);
    },
    stop() {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', rest);
      if (sound) sound.stop();
      else void context.close();
    },
  };
}
