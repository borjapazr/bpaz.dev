import { ear } from '../../shared/stage/ear.ts';
import { inHand } from '../../shared/ui/on-phone.ts';
import { asAFavour } from '../ahead/as-a-favour.ts';
import type { Point3 } from '../domain/camera.ts';
import { hearAnswer, hearOnce, type Listener, type SoundOfNow } from '../domain/listening.ts';
import type { MomentId, Score, ScoreId } from '../domain/soundscape.ts';
import { createAttention } from './attention.ts';
import type { Sound } from './create-sound.ts';
import { createKeeper, type Keeper } from './keep-sounding.ts';

/** How often the sound asks where the visitor is, in milliseconds. An ear does not need more. */
const every = 100;
/** And how many of those times it looks if it is still heard. */
const looksEvery = 4;
/** What the last sound needs to go, in milliseconds, before the ear is closed. */
const fades = 45;

export interface Hearing {
  /** Something has happened at a place, and how big it was: 1 is as big as it gets. */
  once(moment: MomentId, at: Point3, strength: number): void;
  /** The same, when it is the answer to somebody who has pressed it: nothing that is beside it covers it. */
  answer(moment: MomentId, at: Point3, strength: number): void;
  /** Something is about to happen that only happens once: its sound comes before it. */
  prepare(...what: readonly (MomentId | ScoreId)[]): Promise<void>;
  /** Somebody has found something for the first time. */
  chime(): void;
  stop(): void;
}

/** What a browser takes for somebody being there. Moving the mouse is not enough. */
const presses = ['pointerup', 'touchend', 'keydown'] as const;

/** Somebody has already pressed something in this page: a link that brought them here, for example. */
const isAwake = () => 'userActivation' in navigator && navigator.userActivation.hasBeenActive;

/**
 * Turns the sound on. No browser lets a page sound before somebody presses something, and it complains in the
 * console if the page tries. So until then there is not even an audio context. The code of the sound travels
 * when it can be heard, and only for whoever wants to.
 */
export function startHearing(
  where: () => {
    readonly listener: Listener;
    /** Where they are going, if they are on their way. */
    readonly next: Listener | null;
    readonly now: SoundOfNow;
    /** The music of what somebody has found. */
    readonly score: Score | null;
  },
  isMapHere: () => boolean,
): Hearing {
  let context: AudioContext | null = null;
  let keeper: Keeper | null = null;
  let sound: Sound | null = null;
  let stopped = false;
  let isComing = false;
  let isRestComing = false;
  const attention = createAttention(document.hidden);
  function wake() {
    if (!context) {
      context = ear.open();
      context.addEventListener('statechange', begin);
      keeper = createKeeper(context);
    }
    begin();
  }
  async function load(ready: AudioContext) {
    try {
      const { createSound } = await import('./create-sound.ts');
      if (stopped) return;
      sound = createSound(ready);
      // It took a while to come, and they are looking at something else
      if (document.hidden) goQuiet();
    } catch (error) {
      console.warn('The map goes on in silence', error);
    }
  }
  /**
   * What only sounds when something happens travels behind everything else, so that the first time is not the one that
   * is missed. The music of the scenes is eight megabytes: in a hand each piece comes when its scene begins.
   */
  const bringTheRest = (ready: Sound) =>
    asAFavour(async ({ bringAhead }) => bringAhead(await ready.later(!inHand()), () => stopped));
  function begin() {
    if (context?.state !== 'running') return;
    context.removeEventListener('statechange', begin);
    if (isComing) return;
    isComing = true;
    void load(context);
  }
  /** A press may always be the one that a phone was waiting for to give the sound back. */
  const press = () => {
    attention.press();
    wake();
    if (context?.state !== 'running') keeper?.look(false);
  };
  for (const name of presses) document.addEventListener(name, press, true);
  if (isAwake()) wake();
  let turns = 0;
  const timer = setInterval(() => {
    turns += 1;
    if (turns % looksEvery === 0) look();
    const { listener, next, now, score } = where();
    sound?.listen(listener, now, next);
    sound?.accompany(score);
    if (!sound || isRestComing || !isMapHere()) return;
    isRestComing = true;
    void bringTheRest(sound);
  }, every);
  /** It is not turned up until it is really heard: what comes back is what was left, and not a shout. */
  function look() {
    if (document.hidden) return;
    // A phone has one page in front, and does not always say that it is the one that is being looked at
    if (!attention.look(inHand() || document.hasFocus())) return;
    if (keeper?.look(false)) sound?.rest(false);
  }
  /** First it goes down, and then it is closed: a phone goes on saying the last thing that it had in its mouth. */
  function goQuiet() {
    attention.leave();
    sound?.rest(true);
    setTimeout(() => {
      if (document.hidden) keeper?.look(true);
    }, fades);
  }
  // Who leaves takes the sound with them, and finds it again if they come back with the button of the browser. First it
  // goes quiet: closed while it sounds, a phone goes on saying the last thing that it had in its mouth
  const leave = () => {
    attention.leave();
    if (!sound) return;
    sound.rest(true);
    // A page that goes away is not given any other turn, so it is this one that waits for the last sound to go
    const gone = performance.now() + fades;
    while (performance.now() < gone) continue;
    keeper?.look(true);
  };
  const rest = () => {
    if (document.hidden) goQuiet();
    else look();
  };
  document.addEventListener('visibilitychange', rest);
  window.addEventListener('pagehide', leave);
  window.addEventListener('pageshow', rest);
  return {
    once(moment, at, strength) {
      const { listener, now } = where();
      sound?.once(moment, hearOnce(listener, now, moment, at), strength);
    },
    answer(moment, at, strength) {
      sound?.once(moment, hearAnswer(where().listener, moment, at), strength);
    },
    async prepare(...what) {
      await Promise.all(what.map(async (one) => sound?.prepare(one)));
    },
    chime() {
      sound?.chime();
    },
    stop() {
      stopped = true;
      clearInterval(timer);
      for (const name of presses) document.removeEventListener(name, press, true);
      document.removeEventListener('visibilitychange', rest);
      window.removeEventListener('pagehide', leave);
      window.removeEventListener('pageshow', rest);
      ear.forget();
      if (sound) sound.stop();
      else void context?.close();
    },
  };
}
