import { between, burst, chain, filterOf, gainOf, shape, type Studio } from './tools.ts';

/** Twelve tons of granite on the ground: a blow that is felt more than heard, and then some pebbles. */
export function dropStone(studio: Studio, loud: number): void {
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
