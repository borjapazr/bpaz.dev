import {
  between,
  burst,
  chain,
  type CreateVoice,
  filterOf,
  gainOf,
  shape,
  type Studio,
} from './tools.ts';

const pitchOf = (note: number) => 440 * 2 ** ((note - 69) / 12);

interface Note {
  readonly at: number;
  readonly lasts: number;
  readonly note: number;
  readonly loud: number;
}

function play(
  studio: Studio,
  type: OscillatorType,
  { at, lasts, note, loud }: Note,
  to: AudioNode,
) {
  const reed = new OscillatorNode(studio.context, { type, frequency: pitchOf(note) });
  const breath = gainOf(studio, 0);
  shape(breath.gain, at, [
    [0.015, loud],
    [lasts * 0.7, loud * 0.6],
    [lasts, 0.0001],
  ]);
  reed.start(at);
  reed.stop(at + lasts);
  chain(reed, breath, to);
}

/** A drum: a pitch that falls at once. */
function thump(studio: Studio, at: number, loud: number, to: AudioNode): void {
  const skin = new OscillatorNode(studio.context, { frequency: 110 });
  skin.frequency.setValueAtTime(118, at);
  skin.frequency.exponentialRampToValueAtTime(46, at + 0.11);
  const hit = gainOf(studio, 0);
  shape(hit.gain, at, [
    [0.004, loud],
    [0.2, 0.0001],
  ]);
  skin.start(at);
  skin.stop(at + 0.21);
  chain(skin, hit, to);
}

function hiss(studio: Studio, at: number, loud: number, pitch: number, to: AudioNode): void {
  const lasts = 0.06;
  const hit = gainOf(studio, 0);
  shape(hit.gain, at, [
    [0.002, loud],
    [lasts, 0.0001],
  ]);
  chain(burst(studio, 'white', { at, lasts }), filterOf(studio, 'bandpass', pitch, 0.8), hit, to);
}

/** Air and walls take the high notes first. The farther, the less than a drum is left. */
function through(studio: Studio, far: number, near: number) {
  const walls = filterOf(studio, 'lowpass', far, 0.4);
  walls.connect(studio.out);
  return {
    walls,
    come: (now: number, volume: number) => {
      walls.frequency.setTargetAtTime(far + (near - far) * Math.min(1, volume), now, 0.4);
    },
  };
}

/** Writes the music a little ahead of the time, bar by bar. */
function inBars(seconds: number, write: (bar: number, at: number) => void) {
  let bar = 0;
  let next = 0;
  return (now: number): void => {
    // After a silence it starts again from here, and does not run to catch up
    if (next < now) next = now + 0.05;
    while (next < now + 0.6) {
      write(bar, next);
      bar++;
      next += seconds;
    }
  };
}

const minor = [50, 57, 62, 65, 69] as const;
const dominant = [45, 57, 61, 64, 67] as const;
/** Eight bars of a march for a summer night. The tune is ours. */
const tune: readonly (readonly (number | null)[])[] = [
  [74, 77, 81, 77],
  [81, 79, 77, 76],
  [76, 73, 76, 79],
  [79, 77, 76, 74],
  [73, 76, 79, 82],
  [81, 79, 76, 73],
  [74, 77, 81, 86],
  [86, null, 74, null],
];

/** The band of the fiesta, from the other side of the hill. */
export const createParty: CreateVoice = (studio) => {
  const { walls, come } = through(studio, 420, 3200);
  const beat = 60 / 116;
  const write = inBars(beat * 2, (bar, at) => {
    const place = bar % tune.length;
    const [root, ...chord] = place > 1 && place < 6 ? dominant : minor;
    for (const [half, note] of (tune[place] ?? []).entries()) {
      if (note !== null) {
        play(
          studio,
          'sawtooth',
          { at: at + (half * beat) / 2, lasts: beat * 0.46, note, loud: 0.13 },
          walls,
        );
      }
    }
    for (const step of [0, 1]) {
      const on = at + step * beat;
      thump(studio, on, 0.85, walls);
      play(
        studio,
        'triangle',
        { at: on, lasts: beat * 0.6, note: step ? root + 7 : root, loud: 0.4 },
        walls,
      );
      for (const note of chord) {
        play(studio, 'square', { at: on + beat / 2, lasts: beat * 0.3, note, loud: 0.05 }, walls);
      }
      hiss(studio, on + beat / 2, 0.22, 1900, walls);
    }
  });
  return {
    turn(now, volume) {
      come(now, volume * 1.4);
      write(now);
    },
  };
};

const bassLine = [45, 45, 48, 43] as const;

/** LP45, heard through its walls: at first only the drum, and the rest when somebody gets to the door. */
export const createClub: CreateVoice = (studio) => {
  const { walls, come } = through(studio, 130, 1500);
  const beat = 60 / 124;
  const write = inBars(beat * 4, (bar, at) => {
    const root = bassLine[bar % bassLine.length] ?? 45;
    for (let step = 0; step < 4; step++) {
      const on = at + step * beat;
      thump(studio, on, 1, walls);
      hiss(studio, on + beat / 2, 0.3, 7800, walls);
      for (const half of [0.5, 0.75]) {
        play(
          studio,
          'sawtooth',
          { at: on + beat * half, lasts: beat * 0.22, note: root, loud: 0.3 },
          walls,
        );
      }
    }
    for (const note of [root + 24, root + 27, root + 31]) {
      play(studio, 'square', { at: at + beat * 1.5, lasts: beat * 0.4, note, loud: 0.07 }, walls);
      play(studio, 'square', { at: at + beat * 3, lasts: beat * 0.7, note, loud: 0.06 }, walls);
    }
  });
  return {
    turn(now, volume) {
      come(now, volume * 1.6);
      write(now);
    },
  };
};

/** Eight bars in six by eight, for somebody who plays in the shade of the cathedral. Also ours. */
const muineira: readonly (readonly (number | null)[])[] = [
  [67, 72, 74, 76, 74, 72],
  [74, 71, 67, 74, 76, 77],
  [76, 72, 76, 79, 77, 76],
  [74, 71, 74, 67, null, null],
  [67, 72, 74, 76, 77, 79],
  [81, 77, 81, 79, 76, 72],
  [74, 77, 76, 74, 71, 67],
  [72, 71, 72, 72, null, null],
];
/** Bars of music, and bars of silence: whoever listens all day also needs a rest. */
const muineiraRests = { plays: 16, rests: 14 } as const;

/** A bagpipe: a drone that does not breathe, and a chanter that is always a bit angry. */
export const createBagpipe: CreateVoice = (studio) => {
  const { walls, come } = through(studio, 1100, 4200);
  const half = 60 / 112 / 3;
  const drone = gainOf(studio, 0);
  for (const [frequency, loud] of [
    [130.8, 0.5],
    [131.2, 0.4],
    [261.6, 0.16],
  ] as const) {
    const reed = new OscillatorNode(studio.context, { type: 'sawtooth', frequency });
    reed.start();
    chain(reed, filterOf(studio, 'lowpass', 900), gainOf(studio, loud), drone);
  }
  chain(drone, gainOf(studio, 0.16), walls);
  const chanter = filterOf(studio, 'peaking', 1250, 1.1);
  chanter.gain.value = 9;
  chain(chanter, filterOf(studio, 'highpass', 420), gainOf(studio, 0.12), walls);
  const write = inBars(half * 6, (bar, at) => {
    const place = bar % (muineiraRests.plays + muineiraRests.rests);
    if (place === 0) drone.gain.setTargetAtTime(1, at, 0.25);
    if (place === muineiraRests.plays) drone.gain.setTargetAtTime(0, at, 0.3);
    if (place >= muineiraRests.plays) return;
    for (const [index, note] of (muineira[place % muineira.length] ?? []).entries()) {
      if (note === null) continue;
      const on = at + index * half;
      const isLong = (muineira[place % muineira.length] ?? [])[index + 1] === null;
      // On each beat the finger touches the note above, too fast to be counted
      if (index % 3 === 0) {
        play(studio, 'square', { at: on, lasts: 0.045, note: note + 2, loud: 0.7 }, chanter);
      }
      play(
        studio,
        'square',
        {
          at: on + (index % 3 === 0 ? 0.035 : 0),
          lasts: isLong ? half * 3 : half,
          note,
          loud: 0.8,
        },
        chanter,
      );
    }
  });
  return {
    turn(now, volume) {
      come(now, volume);
      write(now);
    },
  };
};

/** The bells that the masks wear round their waist: copper, dry and all at once. */
export const createCowbells: CreateVoice = (studio) => {
  let next = 0;
  return {
    turn(now) {
      while (next < now + 0.15) {
        next = Math.max(next, now) + between(0.05, 0.2);
        const [size, lasts] = [between(0.86, 1.2), between(0.12, 0.28)];
        const metal = filterOf(studio, 'bandpass', 1500 * size, 1.6);
        const hit = gainOf(studio, 0);
        shape(hit.gain, next, [
          [0.002, between(0.08, 0.3)],
          [lasts, 0.0001],
        ]);
        chain(metal, hit, studio.out);
        for (const pitch of [541, 803, 1170]) {
          const wall = new OscillatorNode(studio.context, {
            type: 'square',
            frequency: pitch * size,
          });
          wall.start(next);
          wall.stop(next + lasts);
          chain(wall, gainOf(studio, 0.3), metal);
        }
      }
    },
  };
};

/** The streets of Vigo in December: a strap of small bells that somebody shakes, trotting. */
export const createChristmas: CreateVoice = (studio) => {
  let next = 0;
  let step = 0;
  return {
    turn(now) {
      while (next < now + 0.15) {
        next = Math.max(next, now) + 0.235;
        step++;
        // Four steps and a rest, or it would be a machine
        if (step % 16 > 12) continue;
        const loud = (step % 2 ? 0.05 : 0.09) * between(0.8, 1.15);
        for (const pitch of [4180, 5230, 6120, 7350]) {
          const bell = new OscillatorNode(studio.context, {
            frequency: pitch * between(0.985, 1.015),
          });
          const hit = gainOf(studio, 0);
          const at = next + between(0, 0.02);
          shape(hit.gain, at, [
            [0.003, loud],
            [between(0.1, 0.2), 0.0001],
          ]);
          bell.start(at);
          bell.stop(at + 0.22);
          chain(bell, hit, studio.out);
        }
      }
    },
  };
};
