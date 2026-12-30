/** What of an `AudioContext` is needed to know if it is really heard. */
type Ear = Pick<AudioContext, 'state' | 'currentTime' | 'resume' | 'suspend'>;

/** A promise that nobody waits for: a phone that does not give the sound back yet says no, and it is asked again. */
const quietly = async (asked: Promise<void>): Promise<void> => {
  try {
    await asked;
  } catch {
    // The next look tries again
  }
};

/** Looks in a row with the clock stopped before starting it again. */
const isStuck = 3;

export interface Keeper {
  /**
   * Whether it is really heard. If it is not and somebody is looking at the page, it asks for the sound again. It is
   * called now and then for as long as the map lives.
   */
  look(isHidden: boolean): boolean;
}

/**
 * Who leaves the browser takes the sound with them, and has to find it when they come back. An iPhone takes it away
 * without asking and does not say when it gives it back: for a while it answers that not yet, and sometimes it says
 * that it sounds with its clock stopped. So nobody trusts what it says: what counts is that its clock moves.
 */
export function createKeeper(ear: Ear): Keeper {
  let clock = -1;
  let stopped = 0;
  return {
    look(isHidden) {
      if (isHidden) {
        clock = -1;
        stopped = 0;
        if (ear.state === 'running') void quietly(ear.suspend());
        return false;
      }
      const isMoving = ear.currentTime !== clock;
      clock = ear.currentTime;
      if (ear.state === 'running' && isMoving) {
        stopped = 0;
        return true;
      }
      stopped += 1;
      if (ear.state === 'running' && stopped >= isStuck) {
        stopped = 0;
        void quietly(ear.suspend().then(() => ear.resume()));
      } else void quietly(ear.resume());
      return false;
    },
  };
}
