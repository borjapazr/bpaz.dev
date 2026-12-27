import {
  between,
  burst,
  chain,
  type CreateVoice,
  filterOf,
  gainOf,
  noiseOf,
  shape,
  type Studio,
} from './tools.ts';

/** Calls once when it is time, and then again after a while that is never the same. */
function nowAndThen([least, most]: readonly [number, number], speak: (at: number) => void) {
  let next = -1;
  return (now: number): void => {
    // The first time it does not wait for long: somebody has just arrived
    if (next < 0) next = now + between(0.2, least * 0.6 + 0.2);
    if (now < next) return;
    next = now + between(least, most);
    speak(now);
  };
}

/** Something hard that is hit: each number is a pitch of its own, and high ones die before. */
function ring(
  studio: Studio,
  at: number,
  { pitches, loud, lasts }: { pitches: readonly number[]; loud: number; lasts: number },
  to: AudioNode = studio.out,
): void {
  for (const [index, pitch] of pitches.entries()) {
    const metal = new OscillatorNode(studio.context, { frequency: pitch });
    const hit = gainOf(studio, 0);
    const long = lasts / (1 + index * 0.6);
    shape(hit.gain, at, [
      [0.002, loud / (1 + index)],
      [long, 0.0001],
    ]);
    metal.start(at);
    metal.stop(at + long);
    chain(metal, hit, to);
  }
}

/** The arc: the hum of the mains, cut in pieces, and iron that spits. It is as loud as the light says. */
export const createWelding: CreateVoice = (studio) => {
  const { context } = studio;
  const hum = new OscillatorNode(context, { type: 'square', frequency: 100 });
  const teeth = new OscillatorNode(context, { type: 'sawtooth', frequency: 300 });
  const breaks = gainOf(studio, 0.6);
  for (const [frequency, depth] of [
    [47, 0.35],
    [19.3, 0.25],
  ] as const) {
    const trembles = new OscillatorNode(context, { type: 'square', frequency });
    trembles.start();
    const reach = gainOf(studio, depth);
    trembles.connect(reach);
    reach.connect(breaks.gain);
  }
  hum.start();
  teeth.start();
  chain(hum, gainOf(studio, 0.1), filterOf(studio, 'lowpass', 1400), breaks);
  chain(teeth, gainOf(studio, 0.05), filterOf(studio, 'bandpass', 2600, 0.8), breaks);
  chain(
    noiseOf(studio, 'white'),
    filterOf(studio, 'bandpass', 4800, 0.7),
    gainOf(studio, 0.16),
    breaks,
  );
  breaks.connect(studio.out);
  let next = 0;
  return {
    turn(now) {
      while (next < now + 0.12) {
        next = Math.max(next, now) + between(0.008, 0.07);
        const lasts = between(0.004, 0.02);
        const spit = gainOf(studio, 0);
        shape(spit.gain, next, [
          [0.001, between(0.12, 0.7)],
          [lasts, 0.0001],
        ]);
        chain(
          burst(studio, 'white', { at: next, lasts }),
          filterOf(studio, 'bandpass', between(2400, 7000), 1.6),
          spit,
          studio.out,
        );
      }
    },
  };
};

/** Small waves against the stone, wood that complains, and the tackle that hits the masts. */
export const createHarbour: CreateVoice = (studio) => {
  const lap = nowAndThen([0.5, 1.9], (at) => {
    const lasts = between(0.35, 0.8);
    const water = filterOf(studio, 'bandpass', between(500, 900), 0.8);
    water.frequency.setValueAtTime(between(380, 560), at);
    water.frequency.exponentialRampToValueAtTime(between(900, 1500), at + lasts * 0.4);
    water.frequency.exponentialRampToValueAtTime(420, at + lasts);
    const wave = gainOf(studio, 0);
    shape(wave.gain, at, [
      [lasts * 0.3, between(0.2, 0.5)],
      [lasts, 0.0001],
    ]);
    const side = new StereoPannerNode(studio.context, { pan: between(-0.7, 0.7) });
    chain(burst(studio, 'pink', { at, lasts }), water, wave, side, studio.out);
  });
  const tackle = nowAndThen([1.4, 5.5], (at) => {
    const [pitch, hits] = [between(1500, 2600), Math.floor(between(1, 5))];
    const side = new StereoPannerNode(studio.context, { pan: between(-0.8, 0.8) });
    side.connect(studio.out);
    for (let hit = 0; hit < hits; hit++) {
      const when = at + hit * between(0.18, 0.3);
      const loud = between(0.015, 0.05);
      ring(studio, when, { pitches: [pitch, pitch * 2.76, pitch * 5.4], loud, lasts: 0.5 }, side);
    }
  });
  const wood = nowAndThen([5, 13], (at) => {
    const plank = new OscillatorNode(studio.context, { type: 'sawtooth', frequency: 90 });
    plank.frequency.setValueAtTime(between(70, 95), at);
    plank.frequency.linearRampToValueAtTime(between(110, 160), at + 0.5);
    plank.start(at);
    plank.stop(at + 0.75);
    const creak = gainOf(studio, 0);
    shape(creak.gain, at, [
      [0.25, 0.07],
      [0.7, 0.0001],
    ]);
    chain(plank, filterOf(studio, 'bandpass', 640, 3), creak, studio.out);
  });
  return {
    turn(now) {
      lap(now);
      tackle(now);
      wood(now);
    },
  };
};

/** Somebody hits iron on the other side of the dock, and it comes back from the hull of a ship. */
export const createShipyard: CreateVoice = (studio) => {
  const back = new DelayNode(studio.context, { delayTime: 0.31 });
  const far = filterOf(studio, 'lowpass', 2600);
  far.connect(studio.out);
  chain(far, back, gainOf(studio, 0.3), studio.out);
  chain(
    noiseOf(studio, 'pink'),
    filterOf(studio, 'lowpass', 150),
    gainOf(studio, 0.32),
    studio.out,
  );
  const hammer = nowAndThen([2.6, 7], (at) => {
    const [pitch, hits, pace] = [between(420, 760), Math.floor(between(3, 8)), between(0.32, 0.5)];
    for (let hit = 0; hit < hits; hit++) {
      const when = at + hit * pace * between(0.95, 1.05);
      const loud = between(0.12, 0.26);
      ring(
        studio,
        when,
        { pitches: [pitch, pitch * 2.32, pitch * 4.25, pitch * 6.6], loud, lasts: 0.7 },
        far,
      );
    }
  });
  return { turn: hammer };
};

/** A street: engines that never stop, far away, and now and then one that passes. */
export const createTraffic: CreateVoice = (studio) => {
  chain(
    noiseOf(studio, 'pink'),
    filterOf(studio, 'bandpass', 190, 0.6),
    gainOf(studio, 0.34),
    studio.out,
  );
  const pass = nowAndThen([2.4, 7], (at) => {
    const lasts = between(1.8, 3.2);
    const road = filterOf(studio, 'bandpass', 700, 0.5);
    road.frequency.setValueAtTime(420, at);
    road.frequency.exponentialRampToValueAtTime(between(900, 1300), at + lasts * 0.5);
    road.frequency.exponentialRampToValueAtTime(320, at + lasts);
    const near = gainOf(studio, 0);
    shape(near.gain, at, [
      [lasts * 0.5, between(0.1, 0.24)],
      [lasts, 0.0001],
    ]);
    const way = Math.random() < 0.5 ? -1 : 1;
    const side = new StereoPannerNode(studio.context, { pan: -0.8 * way });
    side.pan.setValueAtTime(-0.8 * way, at);
    side.pan.linearRampToValueAtTime(0.8 * way, at + lasts);
    chain(burst(studio, 'pink', { at, lasts }), road, near, side, studio.out);
  });
  return { turn: pass };
};

/** People who talk, and nobody understands what they say: only the tune of it. */
function createTalkers(studio: Studio, count: number, to: AudioNode) {
  const all = Array.from({ length: count }, (_, index) => {
    const pitch = index % 2 ? between(175, 235) : between(95, 140);
    const voice = new OscillatorNode(studio.context, { type: 'sawtooth', frequency: pitch });
    voice.start();
    const mouth = gainOf(studio, 0);
    const side = new StereoPannerNode(studio.context, { pan: between(-0.8, 0.8) });
    for (const [formant, loud] of [
      [between(420, 620), 1],
      [between(1000, 1700), 0.5],
    ] as const) {
      chain(voice, filterOf(studio, 'bandpass', formant, 4), gainOf(studio, loud), mouth);
    }
    chain(mouth, side, to);
    return { voice, mouth, pitch, next: 0, left: 0 };
  });
  return (now: number): void => {
    for (const one of all) {
      while (one.next < now + 0.2) {
        const at = Math.max(one.next, now);
        if (one.left <= 0) {
          one.left = Math.floor(between(4, 16));
          one.next = at + between(0.4, 3.2);
          continue;
        }
        one.left--;
        const lasts = between(0.09, 0.22);
        const loud = between(0.25, 1);
        one.voice.frequency.setTargetAtTime(one.pitch * between(0.86, 1.22), at, 0.04);
        one.mouth.gain.setTargetAtTime(loud, at, 0.018);
        one.mouth.gain.setTargetAtTime(0, at + lasts * 0.7, 0.03);
        one.next = at + lasts;
      }
    }
  };
}

/** A square at midday: six people who talk, and the shoes of who crosses it. */
export const createPeople: CreateVoice = (studio) => {
  const air = filterOf(studio, 'lowpass', 1700);
  chain(air, gainOf(studio, 0.2), studio.out);
  const talk = createTalkers(studio, 6, air);
  const walk = nowAndThen([3, 9], (at) => {
    const [steps, pace] = [Math.floor(between(5, 12)), between(0.46, 0.58)];
    for (let step = 0; step < steps; step++) {
      const when = at + step * pace;
      const heel = gainOf(studio, 0);
      // It comes closer and goes away
      shape(heel.gain, when, [
        [0.002, 0.11 * Math.sin(((step + 0.7) / (steps + 0.7)) * Math.PI)],
        [0.05, 0.0001],
      ]);
      chain(
        burst(studio, 'white', { at: when, lasts: 0.06 }),
        filterOf(studio, 'bandpass', between(1500, 1900), 1.6),
        heel,
        studio.out,
      );
    }
  });
  return {
    turn(now) {
      talk(now);
      walk(now);
    },
  };
};

/** Four customers under the vine, and bowls that meet. */
export const createFurancho: CreateVoice = (studio) => {
  const vine = filterOf(studio, 'lowpass', 2400);
  chain(vine, gainOf(studio, 0.26), studio.out);
  const talk = createTalkers(studio, 4, vine);
  const toast = nowAndThen([2.5, 8], (at) => {
    for (let bowl = 0; bowl < Math.floor(between(1, 4)); bowl++) {
      const pitch = between(1900, 2700);
      const when = at + bowl * between(0.07, 0.2);
      ring(studio, when, {
        pitches: [pitch, pitch * 1.51, pitch * 2.6],
        loud: between(0.03, 0.08),
        lasts: 0.22,
      });
    }
  });
  return {
    turn(now) {
      talk(now);
      toast(now);
    },
  };
};

/** Some thousands of people who look at the same ball. */
export const createStadium: CreateVoice = (studio) => {
  const crowd = gainOf(studio, 0.24);
  const throat = filterOf(studio, 'bandpass', 620, 0.6);
  chain(noiseOf(studio, 'pink'), throat, crowd, studio.out);
  const chance = nowAndThen([6, 15], (at) => {
    // It grows, and it ends in a goal or in a sigh
    const peak = between(0.45, 1);
    crowd.gain.setTargetAtTime(peak, at, 0.5);
    crowd.gain.setTargetAtTime(0.24, at + between(1.6, 3), 0.9);
    throat.frequency.setTargetAtTime(620 + peak * 420, at, 0.4);
    throat.frequency.setTargetAtTime(620, at + 2.4, 0.8);
  });
  const referee = nowAndThen([11, 26], (at) => {
    const pea = new OscillatorNode(studio.context, { frequency: 2850 });
    const rolls = new OscillatorNode(studio.context, { frequency: 32 });
    const much = gainOf(studio, 110);
    chain(rolls, much);
    much.connect(pea.frequency);
    const blow = gainOf(studio, 0);
    shape(blow.gain, at, [
      [0.02, 0.05],
      [0.32, 0.045],
      [0.4, 0.0001],
    ]);
    for (const one of [pea, rolls]) {
      one.start(at);
      one.stop(at + 0.42);
    }
    chain(pea, blow, studio.out);
  });
  return {
    turn(now) {
      chance(now);
      referee(now);
    },
  };
};

/** The river goes over the paddles, and each one of them says so. */
export const createMill: CreateVoice = (studio) => {
  for (const [pitch, loud] of [
    [520, 0.3],
    [1500, 0.14],
    [3400, 0.05],
  ] as const) {
    chain(
      noiseOf(studio, 'white'),
      filterOf(studio, 'bandpass', pitch, 0.9),
      gainOf(studio, loud),
      studio.out,
    );
  }
  /** Twelve paddles, and nine seconds for a turn. */
  const paddle = nowAndThen([0.72, 0.8], (at) => {
    const wood = new OscillatorNode(studio.context, { frequency: 150 });
    wood.frequency.setValueAtTime(between(140, 175), at);
    wood.frequency.exponentialRampToValueAtTime(80, at + 0.12);
    wood.start(at);
    wood.stop(at + 0.16);
    const knock = gainOf(studio, 0);
    shape(knock.gain, at, [
      [0.004, between(0.18, 0.34)],
      [0.15, 0.0001],
    ]);
    chain(wood, knock, studio.out);
  });
  return { turn: paddle };
};

/** An ear that listens to the sky: its engines, and three notes that nobody has explained yet. */
export const createAntenna: CreateVoice = (studio) => {
  for (const [frequency, loud] of [
    [50, 0.2],
    [100, 0.12],
    [150.6, 0.05],
  ] as const) {
    const engine = new OscillatorNode(studio.context, { type: 'triangle', frequency });
    engine.start();
    chain(engine, gainOf(studio, loud), studio.out);
  }
  const signal = nowAndThen([3.4, 7.5], (at) => {
    const echo = new DelayNode(studio.context, { delayTime: 0.36 });
    const out = gainOf(studio, 0.05);
    out.connect(studio.out);
    chain(out, echo, gainOf(studio, 0.4), studio.out);
    const base = [1046, 1318, 1568][Math.floor(between(0, 3))] ?? 1046;
    for (let note = 0; note < Math.floor(between(3, 9)); note++) {
      const when = at + note * 0.13;
      if (Math.random() < 0.3) continue;
      const tone = new OscillatorNode(studio.context, { frequency: base * (note % 2 ? 1.5 : 1) });
      const gate = gainOf(studio, 0);
      shape(gate.gain, when, [
        [0.008, 1],
        [0.1, 0.0001],
      ]);
      tone.start(when);
      tone.stop(when + 0.11);
      chain(tone, gate, out);
    }
  });
  return { turn: signal };
};

/** The dryer, that comes and goes, and scissors between one and the other. */
export const createSalon: CreateVoice = (studio) => {
  const air = gainOf(studio, 0);
  chain(
    noiseOf(studio, 'white'),
    filterOf(studio, 'bandpass', 1500, 0.5),
    gainOf(studio, 0.3),
    air,
  );
  const engine = new OscillatorNode(studio.context, { type: 'sawtooth', frequency: 236 });
  engine.start();
  chain(engine, filterOf(studio, 'bandpass', 950, 1.2), gainOf(studio, 0.09), air);
  chain(air, filterOf(studio, 'lowpass', 3400), studio.out);
  let snips = 0;
  const dry = nowAndThen([11, 17], (at) => {
    const lasts = between(4, 7);
    air.gain.setTargetAtTime(0.5, at, 0.16);
    engine.frequency.setTargetAtTime(236, at, 0.2);
    air.gain.setTargetAtTime(0, at + lasts, 0.2);
    engine.frequency.setTargetAtTime(120, at + lasts, 0.3);
    snips = at + lasts + 0.8;
  });
  const cut = nowAndThen([0.3, 0.75], (at) => {
    if (at < snips) return;
    for (const [after, pitch] of [
      [0, 5200],
      [0.07, 6400],
    ] as const) {
      const blade = gainOf(studio, 0);
      shape(blade.gain, at + after, [
        [0.003, between(0.05, 0.12)],
        [0.035, 0.0001],
      ]);
      chain(
        burst(studio, 'white', { at: at + after, lasts: 0.04 }),
        filterOf(studio, 'bandpass', pitch, 3),
        blade,
        studio.out,
      );
    }
  });
  return {
    turn(now) {
      dry(now);
      cut(now);
    },
  };
};

/** Somebody types, and somebody made of tin answers. */
export const createWorkshop: CreateVoice = (studio) => {
  const type = nowAndThen([0.8, 3], (at) => {
    let when = at;
    for (let key = 0; key < Math.floor(between(3, 16)); key++) {
      when += between(0.06, 0.19);
      const press = gainOf(studio, 0);
      shape(press.gain, when, [
        [0.001, between(0.05, 0.16)],
        [0.025, 0.0001],
      ]);
      chain(
        burst(studio, 'white', { at: when, lasts: 0.03 }),
        filterOf(studio, 'bandpass', between(1800, 3200), 1.4),
        press,
        studio.out,
      );
    }
  });
  const robot = nowAndThen([5, 12], (at) => {
    let pitch = between(520, 900);
    for (let word = 0; word < Math.floor(between(2, 6)); word++) {
      const when = at + word * 0.12;
      const next = between(480, 1500);
      const tin = new OscillatorNode(studio.context, { type: 'triangle', frequency: pitch });
      tin.frequency.setValueAtTime(pitch, when);
      tin.frequency.exponentialRampToValueAtTime(next, when + 0.1);
      pitch = next;
      const says = gainOf(studio, 0);
      shape(says.gain, when, [
        [0.012, 0.07],
        [0.11, 0.0001],
      ]);
      tin.start(when);
      tin.stop(when + 0.12);
      chain(tin, says, studio.out);
    }
  });
  return {
    turn(now) {
      type(now);
      robot(now);
    },
  };
};
