import { describe, expect, it } from 'vitest';

import { createSharpness, lowestSharpness } from './sharpness.ts';

/** A machine that takes so long for each drawing: a part for the shapes, and another one for each dot. */
function machine(shapes: number, dots: number, sharpest = 1.75) {
  const sharpness = createSharpness(sharpest);
  const cost = () => shapes + dots * (sharpness.now / sharpest) ** 2;
  const seen: number[] = [];
  return {
    sharpness,
    seen,
    /** A screen shows a drawing in one of its turns, never between two. */
    move: (count: number) => {
      for (let drawing = 0; drawing < count; drawing++) {
        sharpness.move(Math.max(1, Math.ceil(cost() * 60 - 0.05)) / 60);
        seen.push(sharpness.now);
      }
    },
    rest: (count: number) => {
      for (let drawing = 0; drawing < count; drawing++) {
        sharpness.rest(Math.max(1, Math.ceil(cost() * 60 - 0.05)) / 60);
        seen.push(sharpness.now);
      }
    },
  };
}
const changes = (seen: readonly number[]) =>
  seen.filter((level, index) => index > 0 && level !== seen[index - 1]).length;

describe('how sharp the map is (PRF-13)', () => {
  it('does not change on a machine that can', () => {
    const { move, rest, seen } = machine(0.004, 0.004);
    move(600);
    rest(600);
    expect(new Set(seen)).toEqual(new Set([1.75]));
  });

  it('gives dots away while that makes it faster', () => {
    const { move, sharpness } = machine(0.004, 0.026);
    move(400);
    expect(sharpness.now).toBeLessThan(1.3);
    expect(sharpness.now).toBeGreaterThanOrEqual(lowestSharpness);
  });

  it('and keeps them when all the work is in the shapes: blurred, it would stumble the same', () => {
    const { move, seen } = machine(0.03, 0.0005);
    move(6000);
    const blurred = seen.filter((level) => level < 1.75).length / seen.length;
    expect(blurred).toBeLessThan(0.12);
    expect(seen.at(-1)).toBe(1.75);
  });

  it('does not take the end of a bad moment for a remedy', () => {
    const sharpness = createSharpness(1.75);
    // Half a second of stumbles, as when a town arrives, and then all goes well
    for (let again = 0; again < 8; again++) {
      for (let drawing = 0; drawing < 30; drawing++) sharpness.move(0.034);
      for (let drawing = 0; drawing < 200; drawing++) {
        sharpness.move(0.0167);
        expect(sharpness.now).toBe(1.75);
      }
    }
  });

  it('does not even try when it is the page that is slow, as on a phone with a good card', () => {
    const sharpness = createSharpness(1.75);
    for (let drawing = 0; drawing < 2000; drawing++) {
      sharpness.move(0.033, 0.018);
      expect(sharpness.now).toBe(1.75);
    }
  });

  it('is whole again a moment after somebody lets go of the map', () => {
    const { move, rest, sharpness } = machine(0.004, 0.026);
    move(400);
    rest(60);
    expect(sharpness.now).toBe(1.75);
  });

  it('goes back at once to what was good when the map moves again, and does not try everything anew', () => {
    const { move, rest, sharpness, seen } = machine(0.004, 0.026);
    move(400);
    const good = sharpness.now;
    rest(60);
    seen.length = 0;
    move(12);
    expect(sharpness.now).toBe(good);
    expect(changes(seen)).toBeLessThanOrEqual(1);
  });

  it('does not go up and down for ever', () => {
    const { move, seen } = machine(0.004, 0.018);
    move(60 * 60);
    expect(changes(seen)).toBeLessThan(24);
  });

  it('asks for less, also when it is still, on a machine that cannot even then', () => {
    const { rest, sharpness } = machine(0.01, 0.07);
    rest(400);
    expect(sharpness.now).toBeLessThan(1.4);
  });
});
