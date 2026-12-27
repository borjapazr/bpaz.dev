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

/** What is heard once, when it happens. */
export const moments: Readonly<Record<MomentId, (studio: Studio, loud: number) => void>> = {
  stone: dropStone,
  breath: breathe,
  splash,
  firework: explode,
};
