import type { Point3 } from '../domain/camera.ts';
import {
  hearOnce,
  type Listener,
  type MomentId,
  type Score,
  type SoundOfNow,
} from '../domain/soundscape.ts';
import type { Sound } from '../sound/create-sound.ts';

/** How often the sound asks where the visitor is, in milliseconds. An ear does not need more. */
const every = 100;

export interface Hearing {
  /** Something has happened at a place, and how big it was: 1 is as big as it gets. */
  once(moment: MomentId, at: Point3, strength: number): void;
  stop(): void;
}

/** What a browser takes for somebody being there. Moving the mouse is not enough. */
const presses = ['pointerup', 'touchend', 'keydown'] as const;

/**
 * Turns the sound on. No browser lets a page sound before somebody presses something, so until then it
 * waits. The code of the sound travels when it can be heard, and only for whoever wants to.
 */
export function startHearing(
  where: () => {
    readonly listener: Listener;
    readonly now: SoundOfNow;
    readonly score: Score | null;
  },
): Hearing {
  const context = new AudioContext();
  let sound: Sound | null = null;
  let stopped = false;
  const wake = () => {
    void context.resume();
  };
  const stopWaiting = () => {
    for (const press of presses) document.removeEventListener(press, wake, true);
  };
  async function load() {
    const { createSound } = await import('../sound/create-sound.ts');
    if (!stopped) sound = createSound(context);
  }
  function begin() {
    if (context.state !== 'running') return;
    context.removeEventListener('statechange', begin);
    stopWaiting();
    void load();
  }
  context.addEventListener('statechange', begin);
  for (const press of presses) document.addEventListener(press, wake, true);
  wake();
  const timer = setInterval(() => {
    const { listener, now, score } = where();
    sound?.listen(listener, now);
    sound?.accompany(score);
  }, every);
  const rest = () => {
    void (document.hidden ? context.suspend() : context.resume());
  };
  // Who leaves takes the sound with them, and finds it again if they come back with the button of the browser
  const leave = () => {
    void context.suspend();
  };
  document.addEventListener('visibilitychange', rest);
  window.addEventListener('pagehide', leave);
  window.addEventListener('pageshow', rest);
  return {
    once(moment, at, strength) {
      sound?.once(moment, hearOnce(where().listener, moment, at), strength);
    },
    stop() {
      stopped = true;
      clearInterval(timer);
      stopWaiting();
      document.removeEventListener('visibilitychange', rest);
      window.removeEventListener('pagehide', leave);
      window.removeEventListener('pageshow', rest);
      if (sound) sound.stop();
      else void context.close();
    },
  };
}
