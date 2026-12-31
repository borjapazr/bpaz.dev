import { describe, expect, it } from 'vitest';

import { createKeeper } from './keep-sounding.ts';

/** A phone, with what it does to the sound of a page. */
function phone() {
  let state: AudioContextState = 'running';
  let isGivenBack = true;
  let isClockStopped = false;
  let seconds = 0;
  const ear = {
    get state() {
      return state;
    },
    get currentTime() {
      return seconds;
    },
    resume: () => {
      if (!isGivenBack) return Promise.reject(new Error('Not yet'));
      state = 'running';
      return Promise.resolve();
    },
    suspend: () => {
      if (isGivenBack) state = 'suspended';
      isClockStopped = false;
      return Promise.resolve();
    },
  };
  const keeper = createKeeper(ear);
  return {
    leave() {
      keeper.look(true);
      state = 'interrupted';
      isGivenBack = false;
    },
    giveBack() {
      isGivenBack = true;
    },
    stopClock() {
      isClockStopped = true;
    },
    /** So many looks, with time going by between them. The last answer is whether it is heard. */
    async look(times: number) {
      let isHeard = false;
      for (let count = 0; count < times; count++) {
        if (state === 'running' && !isClockStopped) seconds += 0.4;
        isHeard = keeper.look(false);
        // One look after another, with time for the phone to answer
        // eslint-disable-next-line no-await-in-loop
        await new Promise(setImmediate);
      }
      return isHeard;
    },
  };
}

describe('the sound of who leaves and comes back (SND-10)', () => {
  it('is left alone while it is heard', async () => {
    expect(await phone().look(5)).toBe(true);
  });

  it('is asked for again until the phone gives it back', async () => {
    const mobile = phone();
    await mobile.look(2);
    mobile.leave();
    expect(await mobile.look(6)).toBe(false);
    mobile.giveBack();
    expect(await mobile.look(3)).toBe(true);
  });

  it('starts again when it says that it sounds and its clock is stopped', async () => {
    const mobile = phone();
    await mobile.look(2);
    mobile.stopClock();
    expect(await mobile.look(2)).toBe(false);
    expect(await mobile.look(5)).toBe(true);
  });
});
