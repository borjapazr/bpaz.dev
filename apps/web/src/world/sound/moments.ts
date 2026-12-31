import type { MomentId } from '../domain/soundscape.ts';
import { between, burst, chain, filterOf, gainOf, shape, type Studio } from './tools.ts';

/** Twelve tons of granite on the ground: a blow that is felt more than heard, and then some pebbles. */
function dropStone(studio: Studio, loud: number): void {
  const at = studio.context.currentTime + 0.01;
  const body = new OscillatorNode(studio.context, { frequency: 70 });
  body.frequency.setValueAtTime(74, at);
  body.frequency.exponentialRampToValueAtTime(27, at + 0.3);
  const weight = gainOf(studio, 0);
  shape(weight.gain, at, [
    [0.006, loud],
    [0.42, 0.0001],
  ]);
  body.start(at);
  body.stop(at + 0.45);
  chain(body, weight, studio.out);

  const earth = gainOf(studio, 0);
  shape(earth.gain, at, [
    [0.008, loud * 1.3],
    [0.09, loud * 0.4],
    [0.5, 0.0001],
  ]);
  chain(
    burst(studio, 'pink', { at, lasts: 0.52 }),
    filterOf(studio, 'lowpass', 330),
    earth,
    studio.out,
  );

  for (let pebble = 0; pebble < 7; pebble++) {
    const falls = at + between(0.1, 0.75);
    const click = gainOf(studio, 0);
    shape(click.gain, falls, [
      [0.002, loud * between(0.05, 0.16)],
      [0.035, 0.0001],
    ]);
    chain(
      burst(studio, 'white', { at: falls, lasts: 0.04 }),
      filterOf(studio, 'bandpass', between(1300, 3400), 5),
      click,
      studio.out,
    );
  }
}

/** The notes that go well with any other one, in semitones over the lowest. */
const notes = [0, 2, 4, 7, 9, 12, 14, 16];
let lastNote = -1;

/** A light that comes on behind its glass: a note of a music box, so soft that one is not sure of having heard it. */
function glass(studio: Studio, loud: number): void {
  const at = studio.context.currentTime + 0.01;
  // Never the same one twice: it is a tune that nobody wrote
  let next = Math.floor(Math.random() * (notes.length - 1));
  if (next >= lastNote) next += 1;
  lastNote = next;
  const frequency = 523.25 * 2 ** ((notes[next] ?? 0) / 12);
  for (const [times, share, lasts] of [
    [1, 1, 1.5],
    [2.76, 0.16, 0.5],
    [5.4, 0.05, 0.16],
  ] as const) {
    const tone = new OscillatorNode(studio.context, { frequency: frequency * times });
    const volume = gainOf(studio, 0);
    shape(volume.gain, at, [
      [0.012, loud * 0.34 * share],
      [lasts * 0.3, loud * 0.12 * share],
      [lasts, 0.0001],
    ]);
    tone.start(at);
    tone.stop(at + lasts + 0.02);
    chain(tone, volume, studio.out);
  }
}

/** A whale that breathes: a big pipe that empties at once, and drops that fall. */
function breathe(studio: Studio, loud: number): void {
  const at = studio.context.currentTime + 0.01;
  const air = gainOf(studio, 0);
  shape(air.gain, at, [
    [0.12, loud * 1.1],
    [0.5, loud * 0.5],
    [1.6, 0.0001],
  ]);
  const pipe = filterOf(studio, 'bandpass', 620, 0.9);
  pipe.frequency.setValueAtTime(980, at);
  pipe.frequency.exponentialRampToValueAtTime(380, at + 1.2);
  chain(burst(studio, 'pink', { at, lasts: 1.65 }), pipe, air, studio.out);

  const drops = gainOf(studio, 0);
  shape(drops.gain, at + 0.35, [
    [0.3, loud * 0.16],
    [1.7, 0.0001],
  ]);
  chain(
    burst(studio, 'white', { at: at + 0.35, lasts: 1.75 }),
    filterOf(studio, 'highpass', 2600),
    drops,
    studio.out,
  );
}

/** A dolphin that goes back into the water. */
function splash(studio: Studio, loud: number): void {
  const at = studio.context.currentTime + 0.01;
  const water = gainOf(studio, 0);
  shape(water.gain, at, [
    [0.012, loud * 0.7],
    [0.08, loud * 0.28],
    [0.55, 0.0001],
  ]);
  const surface = filterOf(studio, 'bandpass', 1500, 0.6);
  surface.frequency.setValueAtTime(2300, at);
  surface.frequency.exponentialRampToValueAtTime(700, at + 0.4);
  chain(burst(studio, 'white', { at, lasts: 0.6 }), surface, water, studio.out);
}

/** A firework: a blow in the chest, its echo, and what crackles afterwards. */
function explode(studio: Studio, loud: number): void {
  const at = studio.context.currentTime + 0.01;
  const blow = gainOf(studio, 0);
  shape(blow.gain, at, [
    [0.005, loud],
    [0.12, loud * 0.35],
    [0.9, 0.0001],
  ]);
  chain(
    burst(studio, 'pink', { at, lasts: 0.95 }),
    filterOf(studio, 'lowpass', between(260, 420)),
    blow,
    studio.out,
  );
  for (let spark = 0; spark < 12; spark++) {
    const pops = at + between(0.25, 1.3);
    const pop = gainOf(studio, 0);
    shape(pop.gain, pops, [
      [0.001, loud * between(0.03, 0.09)],
      [0.02, 0.0001],
    ]);
    chain(
      burst(studio, 'white', { at: pops, lasts: 0.025 }),
      filterOf(studio, 'highpass', 2800),
      pop,
      studio.out,
    );
  }
}

/** Four bells of a bike, and the air under the wheels. */
function takeOff(studio: Studio, loud: number): void {
  const at = studio.context.currentTime + 0.01;
  for (let bell = 0; bell < 4; bell++) {
    for (const ring of [0, 0.13]) {
      const rings = at + bell * 0.34 + ring;
      const voice = new OscillatorNode(studio.context, { frequency: 2050 + bell * 170 });
      const clear = gainOf(studio, 0);
      shape(clear.gain, rings, [
        [0.004, loud * 0.16],
        [0.5, 0.0001],
      ]);
      voice.start(rings);
      voice.stop(rings + 0.55);
      chain(voice, clear, studio.out);
    }
  }
  const air = gainOf(studio, 0);
  shape(air.gain, at + 1.4, [
    [1.4, loud * 0.4],
    [4, 0.0001],
  ]);
  const rises = filterOf(studio, 'bandpass', 500, 0.8);
  rises.frequency.setValueAtTime(260, at + 1.4);
  rises.frequency.exponentialRampToValueAtTime(1300, at + 4.4);
  chain(burst(studio, 'pink', { at: at + 1.4, lasts: 4.2 }), rises, air, studio.out);
}

/** A ball and a sneaker, on the grass: short, low and with some air inside. */
function ball(studio: Studio, loud: number): void {
  const at = studio.context.currentTime + 0.005;
  const skin = new OscillatorNode(studio.context, { frequency: 130 });
  skin.frequency.setValueAtTime(152, at);
  skin.frequency.exponentialRampToValueAtTime(70, at + 0.08);
  const body = gainOf(studio, 0);
  shape(body.gain, at, [
    [0.003, loud * 0.8],
    [0.13, 0.0001],
  ]);
  skin.start(at);
  skin.stop(at + 0.15);
  chain(skin, body, studio.out);
  const slap = gainOf(studio, 0);
  shape(slap.gain, at, [
    [0.002, loud * 0.28],
    [0.05, 0.0001],
  ]);
  chain(
    burst(studio, 'pink', { at, lasts: 0.06 }),
    filterOf(studio, 'bandpass', 620, 0.8),
    slap,
    studio.out,
  );
}

/** Two swords of light: a crack, and the hum that they leave. */
function clash(studio: Studio, loud: number): void {
  const at = studio.context.currentTime + 0.005;
  const crack = gainOf(studio, 0);
  shape(crack.gain, at, [
    [0.004, loud * 0.8],
    [0.09, loud * 0.3],
    [0.42, 0.0001],
  ]);
  const spark = filterOf(studio, 'bandpass', 2400, 1.2);
  spark.frequency.setValueAtTime(4200, at);
  spark.frequency.exponentialRampToValueAtTime(700, at + 0.35);
  chain(burst(studio, 'white', { at, lasts: 0.45 }), spark, crack, studio.out);
  for (const [frequency, much] of [
    [92, 0.5],
    [138.6, 0.28],
  ] as const) {
    const hum = new OscillatorNode(studio.context, { type: 'sawtooth', frequency });
    hum.frequency.setValueAtTime(frequency * 1.6, at);
    hum.frequency.exponentialRampToValueAtTime(frequency, at + 0.3);
    const voice = gainOf(studio, 0);
    shape(voice.gain, at, [
      [0.02, loud * much],
      [0.7, 0.0001],
    ]);
    hum.start(at);
    hum.stop(at + 0.75);
    chain(hum, filterOf(studio, 'lowpass', 620), voice, studio.out);
  }
}

/** Something very heavy that puts a foot on the ground. */
function stepOn(studio: Studio, loud: number): void {
  const at = studio.context.currentTime + 0.005;
  const weight = new OscillatorNode(studio.context, { frequency: 58 });
  weight.frequency.setValueAtTime(66, at);
  weight.frequency.exponentialRampToValueAtTime(30, at + 0.22);
  const body = gainOf(studio, 0);
  shape(body.gain, at, [
    [0.008, loud],
    [0.32, 0.0001],
  ]);
  weight.start(at);
  weight.stop(at + 0.36);
  chain(weight, body, studio.out);
  const ground = gainOf(studio, 0);
  shape(ground.gain, at, [
    [0.01, loud * 0.5],
    [0.2, 0.0001],
  ]);
  chain(
    burst(studio, 'pink', { at, lasts: 0.22 }),
    filterOf(studio, 'lowpass', 420),
    ground,
    studio.out,
  );
}

/** A throat of two metres: two voices that do not agree, and a lot of air. */
function roar(studio: Studio, loud: number): void {
  const at = studio.context.currentTime + 0.01;
  const throat = filterOf(studio, 'bandpass', 480, 0.7);
  throat.frequency.setValueAtTime(260, at);
  throat.frequency.exponentialRampToValueAtTime(980, at + 0.5);
  throat.frequency.exponentialRampToValueAtTime(210, at + 2.1);
  const voice = gainOf(studio, 0);
  shape(voice.gain, at, [
    [0.18, loud * 0.9],
    [1.3, loud * 0.6],
    [2.2, 0.0001],
  ]);
  for (const [frequency, trembles] of [
    [74, 23],
    [111, 31],
  ] as const) {
    const cord = new OscillatorNode(studio.context, { type: 'sawtooth', frequency });
    cord.frequency.setValueAtTime(frequency * 0.7, at);
    cord.frequency.exponentialRampToValueAtTime(frequency * 1.8, at + 0.45);
    cord.frequency.exponentialRampToValueAtTime(frequency * 0.55, at + 2.1);
    const wobble = new OscillatorNode(studio.context, { frequency: trembles });
    const much = gainOf(studio, frequency * 0.16);
    chain(wobble, much);
    much.connect(cord.frequency);
    for (const one of [cord, wobble]) {
      one.start(at);
      one.stop(at + 2.25);
    }
    chain(cord, throat);
  }
  chain(burst(studio, 'pink', { at, lasts: 2.2 }), throat);
  chain(throat, voice, studio.out);
}

/** Corn at full speed. It sounds as everybody knows that it has to sound. */
function shoot(studio: Studio, loud: number): void {
  for (const wait of [0, 0.13, 0.26]) {
    const at = studio.context.currentTime + 0.005 + wait;
    const ray = new OscillatorNode(studio.context, { type: 'square', frequency: 1500 });
    ray.frequency.setValueAtTime(1900, at);
    ray.frequency.exponentialRampToValueAtTime(190, at + 0.17);
    const thin = gainOf(studio, 0);
    shape(thin.gain, at, [
      [0.004, loud * 0.2],
      [0.18, 0.0001],
    ]);
    ray.start(at);
    ray.stop(at + 0.2);
    chain(ray, filterOf(studio, 'lowpass', 3200), thin, studio.out);
  }
}

/** A sleeve that goes through the air. */
function kick(studio: Studio, loud: number): void {
  const at = studio.context.currentTime + 0.005;
  const air = filterOf(studio, 'bandpass', 900, 1.4);
  air.frequency.setValueAtTime(500, at);
  air.frequency.exponentialRampToValueAtTime(2600, at + 0.12);
  const sleeve = gainOf(studio, 0);
  shape(sleeve.gain, at, [
    [0.05, loud * 0.7],
    [0.2, 0.0001],
  ]);
  chain(burst(studio, 'white', { at, lasts: 0.22 }), air, sleeve, studio.out);
}

/** Four engines that never have the same speed. A stretch of them: the next one comes before it ends. */
function outboards(studio: Studio, loud: number): void {
  const at = studio.context.currentTime + 0.01;
  const exhaust = filterOf(studio, 'lowpass', 420 + loud * 900, 0.8);
  const voice = gainOf(studio, 0);
  shape(voice.gain, at, [
    [0.12, loud * 0.34],
    [0.55, loud * 0.3],
    [0.95, 0.0001],
  ]);
  for (const detune of [-14, 5, 11]) {
    const engine = new OscillatorNode(studio.context, {
      type: 'sawtooth',
      frequency: 62 + loud * 74 + between(-2, 2),
      detune,
    });
    engine.start(at);
    engine.stop(at + 1);
    chain(engine, exhaust);
  }
  chain(
    burst(studio, 'white', { at, lasts: 0.95 }),
    filterOf(studio, 'bandpass', 1700, 0.6),
    gainOf(studio, 0.35),
    exhaust,
  );
  chain(exhaust, voice, studio.out);
}

/** A small motor and its air: on, a while, and off. */
function dry(studio: Studio, loud: number): void {
  const at = studio.context.currentTime + 0.01;
  const air = gainOf(studio, 0);
  shape(air.gain, at, [
    [0.35, loud * 0.3],
    [3.2, loud * 0.28],
    [3.9, 0.0001],
  ]);
  chain(burst(studio, 'pink', { at, lasts: 4 }), filterOf(studio, 'bandpass', 1500, 0.6), air);
  const motor = new OscillatorNode(studio.context, { type: 'sawtooth', frequency: 60 });
  motor.frequency.setValueAtTime(60, at);
  motor.frequency.exponentialRampToValueAtTime(210, at + 0.4);
  motor.frequency.setValueAtTime(210, at + 3.2);
  motor.frequency.exponentialRampToValueAtTime(50, at + 3.9);
  motor.start(at);
  motor.stop(at + 4);
  chain(motor, filterOf(studio, 'lowpass', 700), gainOf(studio, 0.18), air);
  air.connect(studio.out);
}

/** Two notes that wobble, from one height to another: everything that comes from the sky sounds like this. */
function whirr(
  studio: Studio,
  loud: number,
  { from, to, lasts, trembles }: Readonly<Record<'from' | 'to' | 'lasts' | 'trembles', number>>,
): void {
  const at = studio.context.currentTime + 0.01;
  const voice = gainOf(studio, 0);
  shape(voice.gain, at, [
    [0.4, loud * 0.3],
    [lasts * 0.8, loud * 0.34],
    [lasts, 0.0001],
  ]);
  const hand = new OscillatorNode(studio.context, { frequency: trembles });
  const much = gainOf(studio, from * 0.04);
  chain(hand, much);
  for (const high of [1, 1.5]) {
    const note = new OscillatorNode(studio.context, { frequency: from * high });
    note.frequency.setValueAtTime(from * high, at);
    note.frequency.exponentialRampToValueAtTime(to * high, at + lasts * 0.85);
    much.connect(note.frequency);
    note.start(at);
    note.stop(at + lasts);
    chain(note, gainOf(studio, high === 1 ? 0.7 : 0.3), voice);
  }
  hand.start(at);
  hand.stop(at + lasts);
  voice.connect(studio.out);
}

/** The ground that trembles, and what comes loose. */
function rumble(studio: Studio, loud: number): void {
  const at = studio.context.currentTime + 0.01;
  const earth = gainOf(studio, 0);
  shape(earth.gain, at, [
    [1.4, loud],
    [3, loud * 0.8],
    [4.4, 0.0001],
  ]);
  chain(burst(studio, 'pink', { at, lasts: 4.5 }), filterOf(studio, 'lowpass', 160), earth);
  earth.connect(studio.out);
}

/** The air that tears, and what is left of it going round the hills. */
function roll(studio: Studio, loud: number): void {
  const at = studio.context.currentTime + 0.01;
  const crack = gainOf(studio, 0);
  shape(crack.gain, at, [
    [0.02, loud * 0.8],
    [0.3, 0.0001],
  ]);
  chain(burst(studio, 'white', { at, lasts: 0.35 }), filterOf(studio, 'lowpass', 1800), crack);
  crack.connect(studio.out);
  const hills = gainOf(studio, 0);
  shape(hills.gain, at, [
    [0.15, loud * 1.2],
    [0.9, loud * 0.5],
    [1.5, loud * 0.8],
    [2.7, loud * 0.35],
    [5, 0.0001],
  ]);
  chain(burst(studio, 'pink', { at, lasts: 5.1 }), filterOf(studio, 'lowpass', 140), hills);
  hills.connect(studio.out);
}

/** Four notes that climb, as of a harp far away. */
function flourish(studio: Studio, loud: number): void {
  for (const [index, frequency] of [392, 493.9, 587.3, 784].entries()) {
    const at = studio.context.currentTime + 0.01 + index * 0.11;
    const string = new OscillatorNode(studio.context, { frequency, type: 'triangle' });
    const plucked = gainOf(studio, 0);
    shape(plucked.gain, at, [
      [0.006, loud * 0.16],
      [1.4, 0.0001],
    ]);
    string.start(at);
    string.stop(at + 1.5);
    chain(string, plucked, studio.out);
  }
}

/** Canvas that fills, one sail after another. */
function openSails(studio: Studio, loud: number): void {
  for (const wait of [0, 0.5, 1.1, 1.8]) {
    const at = studio.context.currentTime + 0.01 + wait;
    const clap = gainOf(studio, 0);
    shape(clap.gain, at, [
      [0.05, loud * 0.6],
      [0.5, 0.0001],
    ]);
    chain(burst(studio, 'pink', { at, lasts: 0.55 }), filterOf(studio, 'bandpass', 480, 0.8), clap);
    clap.connect(studio.out);
  }
}

/** Two short blows of a pea that jumps inside of its whistle. */
function whistle(studio: Studio, loud: number): void {
  const at = studio.context.currentTime + 0.01;
  for (const [begins, lasts] of [
    [0, 0.16],
    [0.24, 0.42],
  ] as const) {
    const air = new OscillatorNode(studio.context, { frequency: 2850 });
    const pea = new OscillatorNode(studio.context, { frequency: 34 });
    const jumps = gainOf(studio, 210);
    pea.connect(jumps).connect(air.frequency);
    const volume = gainOf(studio, 0);
    shape(volume.gain, at + begins, [
      [0.012, loud * 0.16],
      [lasts - 0.03, loud * 0.14],
      [lasts, 0.0001],
    ]);
    for (const one of [air, pea]) {
      one.start(at + begins);
      one.stop(at + begins + lasts + 0.03);
    }
    chain(air, volume, studio.out);
  }
}

/** A horn over the sea, as deep as it is said, and the same coming back from the hills. */
function blowHorn(
  studio: Studio,
  loud: number,
  { pitch, lasts }: { readonly pitch: number; readonly lasts: number },
): void {
  const { context } = studio;
  const at = context.currentTime + 0.01;
  const horn = gainOf(studio, 0);
  shape(horn.gain, at, [
    [0.5, loud * 0.5],
    [lasts * 0.72, loud * 0.55],
    [lasts, 0.0001],
  ]);
  const mouth = filterOf(studio, 'lowpass', 620, 1.2);
  chain(mouth, horn, studio.out);
  const back = new DelayNode(context, { delayTime: 0.72 });
  chain(horn, back, gainOf(studio, 0.28), studio.out);
  for (const [times, share] of [
    [1, 0.5],
    [1.007, 0.45],
    [2, 0.3],
    [3, 0.12],
  ] as const) {
    const reed = new OscillatorNode(context, { type: 'sawtooth', frequency: pitch * times });
    reed.frequency.setValueAtTime(pitch * times * 0.94, at);
    reed.frequency.linearRampToValueAtTime(pitch * times, at + 0.4);
    reed.frequency.linearRampToValueAtTime(pitch * times * 0.95, at + lasts);
    reed.start(at);
    reed.stop(at + lasts);
    chain(reed, gainOf(studio, share), mouth);
  }
}

/** Hundreds of people at once: with a goal they go up and stay up, and with a miss they fall. */
function crowdSays(
  studio: Studio,
  loud: number,
  { rises, lasts, from, to }: { rises: number; lasts: number; from: number; to: number },
): void {
  const at = studio.context.currentTime + 0.01;
  for (const [times, share] of [
    [1, 1],
    [2.3, 0.45],
  ] as const) {
    const mouths = filterOf(studio, 'bandpass', from * times, 1.4);
    mouths.frequency.setValueAtTime(from * times, at);
    mouths.frequency.exponentialRampToValueAtTime(to * times, at + lasts);
    const volume = gainOf(studio, 0);
    shape(volume.gain, at, [
      [rises, loud * share * 1.5],
      [lasts * 0.55, loud * share],
      [lasts, 0.0001],
    ]);
    chain(burst(studio, 'pink', { at, lasts: lasts + 0.1 }), mouths, volume, studio.out);
  }
}

/** What is heard once, when it happens. */
export const moments: Readonly<Record<MomentId, (studio: Studio, loud: number) => void>> = {
  stone: dropStone,
  breath: breathe,
  splash,
  firework: explode,
  takeOff,
  ball,
  clash,
  roar,
  step: stepOn,
  shoot,
  kick,
  whistle,
  goal: (studio, loud) => {
    crowdSays(studio, loud, { rises: 0.25, lasts: 4.2, from: 620, to: 780 });
  },
  miss: (studio, loud) => {
    crowdSays(studio, loud * 0.8, { rises: 0.3, lasts: 1.9, from: 640, to: 380 });
  },
  outboards,
  dryer: dry,
  saucer: (studio, loud) => {
    whirr(studio, loud, { from: 720, to: 240, lasts: 3.6, trembles: 7 });
  },
  beam: (studio, loud) => {
    whirr(studio, loud, { from: 300, to: 1100, lasts: 4.6, trembles: 5.5 });
  },
  rumble,
  foghorn: (studio, loud) => {
    blowHorn(studio, loud, { pitch: 98, lasts: 3.6 });
  },
  horn: (studio, loud) => {
    blowHorn(studio, loud, { pitch: 73.4, lasts: 4.4 });
  },
  glass,
  sails: openSails,
  thunder: roll,
  found: flourish,
};
