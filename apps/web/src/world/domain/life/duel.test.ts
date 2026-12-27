import { describe, expect, it } from 'vitest';

import type { Point3 } from '../camera.ts';
import { add, dot, lengthOf } from '../vector.ts';
import { bladeAt, boutTakes, clashAt, clashes, fencerAt, flashAt, heightOf } from './duel.ts';
import { court } from './game.ts';

const step = 1 / 60;
const bout = Array.from({ length: Math.floor(boutTakes / step) }, (_, frame) => frame * step);

/** How far two straight pieces are from each other, asked in enough points. */
function gapBetween([a, b]: readonly [Point3, Point3], [c, d]: readonly [Point3, Point3]): number {
  const along = add(d, c, -1);
  const size = dot(along, along);
  let least = Infinity;
  for (let part = 0; part <= 40; part++) {
    const from = add(a, add(b, a, -1), part / 40);
    const amount = Math.min(1, Math.max(0, dot(add(from, c, -1), along) / size));
    least = Math.min(least, lengthOf(add(from, add(c, along, amount), -1)));
  }
  return least;
}

describe('the duel of the two brothers', () => {
  it('stays on the court, and nobody goes through anybody', () => {
    for (const seconds of bout) {
      const [mauro, borja] = [fencerAt('mauro', seconds), fencerAt('borja', seconds)];
      for (const { x, z } of [mauro, borja]) {
        expect(Math.abs(x)).toBeLessThan(court.wide / 2);
        expect(z).toBeGreaterThan(0.9);
        expect(z).toBeLessThan(court.deep);
      }
    }
    const onTheirFeet = bout
      .map((seconds) => [fencerAt('mauro', seconds), fencerAt('borja', seconds)] as const)
      .filter(([mauro, borja]) => mauro.up < heightOf('borja', borja));
    for (const [mauro, borja] of onTheirFeet) {
      expect(Math.hypot(mauro.x - borja.x, mauro.z - borja.z)).toBeGreaterThan(0.6);
    }
  });

  it('has its sparks where the swords meet', () => {
    for (const at of clashes) {
      const gap = gapBetween(bladeAt('mauro', at), bladeAt('borja', at));
      expect(gap, `at ${at}`).toBeLessThan(0.1);
      expect(flashAt(at)).toBe(1);
      expect(clashAt(at).y).toBeGreaterThan(0.4);
    }
    expect(flashAt(0.5)).toBe(0);
  });

  it('never has a sword in the ground, and ends as it begins', () => {
    for (const seconds of bout) {
      expect(bladeAt('mauro', seconds)[1].y).toBeGreaterThan(0);
      expect(bladeAt('borja', seconds)[1].y).toBeGreaterThan(0);
    }
    const [end, start] = [fencerAt('mauro', boutTakes - 0.001), fencerAt('mauro', 0)];
    expect(lengthOf(add(end, start, -1))).toBeLessThan(0.02);
  });
});
