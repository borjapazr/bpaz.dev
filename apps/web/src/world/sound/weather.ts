import {
  between,
  burst,
  chain,
  type CreateVoice,
  filterOf,
  gainOf,
  noiseOf,
  shape,
} from './tools.ts';

/** The rumble that never stops and, over it, waves that come, break and go back, each on its side. */
export const createSea: CreateVoice = (studio) => {
  chain(
    noiseOf(studio, 'pink'),
    filterOf(studio, 'highpass', 90),
    filterOf(studio, 'lowpass', 420),
    gainOf(studio, 0.26),
    studio.out,
  );
  let next = 0;
  return {
    turn(now) {
      if (now < next) return;
      next = now + between(3.6, 6.2);
      const [comes, goes] = [between(1.8, 2.8), between(3, 4.4)];
      const lasts = comes + goes;
      const water = filterOf(studio, 'bandpass', 500, 0.45);
      water.frequency.setValueAtTime(420, now);
      water.frequency.exponentialRampToValueAtTime(between(1900, 2900), now + comes);
      water.frequency.exponentialRampToValueAtTime(700, now + lasts);
      const swell = gainOf(studio, 0);
      shape(swell.gain, now, [
        [comes * 0.7, between(0.12, 0.2)],
        [comes, between(0.42, 0.7)],
        [comes + goes * 0.35, 0.18],
        [lasts, 0.0001],
      ]);
      const side = new StereoPannerNode(studio.context, { pan: between(-0.6, 0.6) });
      chain(burst(studio, 'white', { at: now, lasts }), water, swell, side, studio.out);
    },
  };
};

/** Air that whistles a little higher and a little lower, and never the same twice. */
export const createWind: CreateVoice = (studio) => {
  const throat = filterOf(studio, 'bandpass', 320, 0.9);
  const breath = gainOf(studio, 0.6);
  chain(noiseOf(studio, 'pink'), throat, breath, studio.out);
  let next = 0;
  return {
    turn(now, volume) {
      if (now < next) return;
      next = now + between(0.7, 1.7);
      throat.frequency.setTargetAtTime(between(190, 330 + volume * 420), now, 0.6);
      breath.gain.setTargetAtTime(between(0.35, 1), now, 0.5);
    },
  };
};

/** Drops on leaves, on top, and on the ground, below. */
export const createRain: CreateVoice = (studio) => {
  chain(
    noiseOf(studio, 'white'),
    filterOf(studio, 'highpass', 1500, 0.5),
    filterOf(studio, 'lowpass', 7500, 0.4),
    gainOf(studio, 0.17),
    studio.out,
  );
  chain(
    noiseOf(studio, 'pink'),
    filterOf(studio, 'bandpass', 480, 0.5),
    gainOf(studio, 0.3),
    studio.out,
  );
  return {};
};

/** Four spouts on a stone bowl. */
export const createFountain: CreateVoice = (studio) => {
  const { context } = studio;
  for (const [pitch, loud, speed] of [
    [880, 0.24, 5.3],
    [1750, 0.15, 7.9],
    [3200, 0.06, 11.7],
  ] as const) {
    const spout = gainOf(studio, loud);
    const splash = new OscillatorNode(context, { frequency: speed });
    const depth = gainOf(studio, loud * 0.35);
    splash.connect(depth);
    depth.connect(spout.gain);
    splash.start();
    chain(noiseOf(studio, 'white'), filterOf(studio, 'bandpass', pitch, 1.1), spout, studio.out);
  }
  return {};
};

/** A low roar and wood that cracks. */
export const createFire: CreateVoice = (studio) => {
  chain(noiseOf(studio, 'pink'), filterOf(studio, 'lowpass', 260), gainOf(studio, 0.7), studio.out);
  let next = 0;
  return {
    turn(now) {
      // Several at once, and then nothing for a moment
      while (next < now + 0.12) {
        next = Math.max(next, now) + between(0.01, 0.24) * (Math.random() < 0.12 ? 3 : 1);
        const lasts = between(0.006, 0.03);
        const crack = gainOf(studio, 0);
        shape(crack.gain, next, [
          [0.001, between(0.15, 0.9)],
          [lasts, 0.0001],
        ]);
        chain(
          burst(studio, 'white', { at: next, lasts }),
          filterOf(studio, 'bandpass', between(1100, 4200), 2.2),
          crack,
          studio.out,
        );
      }
    },
  };
};

/** The horn of the lighthouse. It only speaks when nobody can see its light. */
export const createFoghorn: CreateVoice = (studio) => {
  const { context } = studio;
  let next = 0;
  return {
    turn(now) {
      if (now < next) return;
      next = now + between(19, 26);
      const lasts = 3.6;
      const horn = gainOf(studio, 0);
      shape(horn.gain, now, [
        [0.5, 0.5],
        [2.6, 0.55],
        [lasts, 0.0001],
      ]);
      const mouth = filterOf(studio, 'lowpass', 620, 1.2);
      chain(mouth, horn, studio.out);
      // The same, coming back from the hills
      const back = new DelayNode(context, { delayTime: 0.72 });
      chain(horn, back, gainOf(studio, 0.28), studio.out);
      for (const [pitch, loud] of [
        [98, 0.5],
        [98.7, 0.45],
        [196, 0.3],
        [293.7, 0.12],
      ] as const) {
        const reed = new OscillatorNode(context, { type: 'sawtooth', frequency: pitch });
        reed.frequency.setValueAtTime(pitch * 0.94, now);
        reed.frequency.linearRampToValueAtTime(pitch, now + 0.4);
        reed.frequency.linearRampToValueAtTime(pitch * 0.95, now + lasts);
        reed.start(now);
        reed.stop(now + lasts);
        chain(reed, gainOf(studio, loud), mouth);
      }
    },
  };
};
