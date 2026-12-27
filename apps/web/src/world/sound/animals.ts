import { between, chain, type CreateVoice, filterOf, gainOf, shape } from './tools.ts';

/** A cry that goes up at once and falls, several times, each one a bit lower and more tired. */
export const createGulls: CreateVoice = (studio) => {
  const { context } = studio;
  let next = 0;
  return {
    turn(now) {
      if (now < next) return;
      next = now + between(4, 13);
      const pitch = between(880, 1120);
      const side = new StereoPannerNode(context, { pan: between(-0.8, 0.8) });
      chain(side, gainOf(studio, between(0.1, 0.24)), studio.out);
      const cries = Math.floor(between(2, 7));
      for (let cry = 0; cry < cries; cry++) {
        const at = now + cry * between(0.3, 0.38);
        const lasts = between(0.2, 0.3);
        const tired = 1 - cry * 0.025;
        const voice = new OscillatorNode(context, { type: 'sawtooth', frequency: pitch });
        voice.frequency.setValueAtTime(pitch * 0.82 * tired, at);
        voice.frequency.exponentialRampToValueAtTime(pitch * 1.45 * tired, at + 0.05);
        voice.frequency.exponentialRampToValueAtTime(pitch * 0.86 * tired, at + lasts);
        voice.start(at);
        voice.stop(at + lasts);
        const throat = gainOf(studio, 0);
        shape(throat.gain, at, [
          [0.03, 1],
          [lasts * 0.6, 0.6],
          [lasts, 0.0001],
        ]);
        chain(voice, filterOf(studio, 'bandpass', 2300, 1.6), throat, side);
      }
    },
  };
};

/** Somebody in the meadow who has just remembered something. */
export const createCows: CreateVoice = (studio) => {
  const { context } = studio;
  let next = -1;
  return {
    turn(now) {
      if (next < 0) next = now + between(1, 4);
      if (now < next) return;
      next = now + between(8, 21);
      const [pitch, lasts] = [between(104, 150), between(1.3, 2.3)];
      const side = new StereoPannerNode(context, { pan: between(-0.6, 0.6) });
      const throat = gainOf(studio, 0);
      shape(throat.gain, now, [
        [0.16, 0.3],
        [lasts * 0.6, 0.42],
        [lasts, 0.0001],
      ]);
      chain(throat, side, studio.out);
      const cord = new OscillatorNode(context, { type: 'sawtooth', frequency: pitch });
      cord.frequency.setValueAtTime(pitch * 0.82, now);
      cord.frequency.linearRampToValueAtTime(pitch * 1.08, now + lasts * 0.35);
      cord.frequency.linearRampToValueAtTime(pitch * 1.02, now + lasts * 0.7);
      cord.frequency.linearRampToValueAtTime(pitch * 0.7, now + lasts);
      // The mouth starts closed, "m", and opens, "u"
      for (const [closed, open, loud] of [
        [240, 430, 1],
        [620, 940, 0.42],
        [1900, 2300, 0.08],
      ] as const) {
        const mouth = filterOf(studio, 'bandpass', closed, 3.4);
        mouth.frequency.setValueAtTime(closed, now);
        mouth.frequency.linearRampToValueAtTime(open, now + lasts * 0.4);
        mouth.frequency.linearRampToValueAtTime(closed, now + lasts);
        chain(cord, mouth, gainOf(studio, loud), throat);
      }
      cord.start(now);
      cord.stop(now + lasts);
    },
  };
};

/** Small birds in the trees: phrases of a few notes, and somebody who answers from another branch. */
export const createBirds: CreateVoice = (studio) => {
  const { context } = studio;
  let next = 0;
  return {
    turn(now) {
      if (now < next) return;
      next = now + between(0.9, 4.2);
      const [high, notes] = [between(2700, 4600), Math.floor(between(2, 8))];
      const [step, turnsUp] = [between(0.07, 0.17), Math.random() < 0.5];
      const side = new StereoPannerNode(context, { pan: between(-0.9, 0.9) });
      chain(side, gainOf(studio, between(0.03, 0.09)), studio.out);
      for (let note = 0; note < notes; note++) {
        const at = now + note * step;
        const lasts = step * between(0.5, 0.85);
        const pitch = high * (1 + (note % 2 ? 0.12 : 0) + note * 0.012);
        const voice = new OscillatorNode(context, { frequency: pitch });
        voice.frequency.setValueAtTime(pitch * (turnsUp ? 0.86 : 1.16), at);
        voice.frequency.exponentialRampToValueAtTime(pitch * (turnsUp ? 1.1 : 0.9), at + lasts);
        voice.start(at);
        voice.stop(at + lasts);
        const throat = gainOf(studio, 0);
        shape(throat.gain, at, [
          [lasts * 0.25, 1],
          [lasts, 0.0001],
        ]);
        chain(voice, throat, side);
      }
    },
  };
};

/** Three crickets, each one with its pitch and its own idea of the time. */
export const createCrickets: CreateVoice = (studio) => {
  const { context } = studio;
  const singers = [
    { pitch: 4180, every: 0.62, side: -0.6, loud: 0.05 },
    { pitch: 4460, every: 0.74, side: 0.1, loud: 0.035 },
    { pitch: 4720, every: 0.55, side: 0.7, loud: 0.028 },
  ].map(({ pitch, every, side, loud }) => {
    const wings = gainOf(studio, 0);
    const voice = new OscillatorNode(context, { frequency: pitch });
    voice.start();
    chain(voice, wings, new StereoPannerNode(context, { pan: side }), studio.out);
    return { wings, every, loud, next: Math.random() };
  });
  return {
    turn(now) {
      for (const singer of singers) {
        while (singer.next < now + 0.2) {
          const at = Math.max(singer.next, now);
          // Three quick strokes for each song
          for (let stroke = 0; stroke < 3; stroke++) {
            const start = at + stroke * 0.042;
            singer.wings.gain.setTargetAtTime(singer.loud, start, 0.004);
            singer.wings.gain.setTargetAtTime(0, start + 0.02, 0.006);
          }
          singer.next = at + singer.every * between(0.96, 1.05) + (Math.random() < 0.04 ? 2 : 0);
        }
      }
    },
  };
};
