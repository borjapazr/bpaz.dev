import { describe, expect, it } from 'vitest';

import { add, lengthOf } from '../vector.ts';
import {
  ballAt,
  ballRadius,
  type Brother,
  court,
  hoop,
  playerAt,
  roundTakes,
  tall,
} from './game.ts';
import { handOf } from './pose.ts';

const step = 1 / 60;
const round = Array.from({ length: Math.floor(roundTakes / step) }, (_, frame) => frame * step);
const brothers = ['mauro', 'borja'] as const satisfies readonly Brother[];
const apart = (a: Parameters<typeof add>[0], b: Parameters<typeof add>[1]) =>
  lengthOf(add(a, b, -1));

describe('the game of the two brothers', () => {
  it('stays on the court, and nobody goes through anybody', () => {
    for (const seconds of round) {
      const [mauro, borja] = brothers.map((who) => playerAt(who, seconds));
      if (!mauro || !borja) throw new Error('Somebody is missing');
      for (const { x, z } of [mauro, borja]) {
        expect(Math.abs(x)).toBeLessThan(court.wide / 2);
        expect(z).toBeGreaterThan(0.9);
        expect(z).toBeLessThan(court.deep);
      }
      expect(Math.hypot(mauro.x - borja.x, mauro.z - borja.z)).toBeGreaterThan(0.5);
    }
  });

  it('has a ball that never sinks and never jumps from one place to another', () => {
    for (const seconds of round) {
      const ball = ballAt(seconds);
      expect(ball.y).toBeGreaterThan(ballRadius - 0.001);
      expect(apart(ball, ballAt(seconds + step))).toBeLessThan(0.3);
    }
  });

  it('goes through the hoop from above, once, and it is Mauro who scores', () => {
    const through = round.filter((seconds) => {
      const [ball, next] = [ballAt(seconds), ballAt(seconds + step)];
      const isInside = Math.hypot(ball.x - hoop.x, ball.z - hoop.z) < 0.1;
      return isInside && ball.y >= hoop.y && next.y < hoop.y;
    });
    expect(through).toHaveLength(1);
    expect(through[0]).toBeLessThan(roundTakes / 2);
  });

  it('is stopped by a hand and not by the air', () => {
    const at = 12.52;
    expect(apart(ballAt(at), handOf(playerAt('mauro', at), 'right', tall.mauro))).toBeLessThan(0.1);
  });

  it('ends as it begins', () => {
    for (const who of brothers) {
      const [end, start] = [playerAt(who, roundTakes - 0.001), playerAt(who, 0)];
      expect(apart(end, start)).toBeLessThan(0.02);
    }
    expect(apart(ballAt(roundTakes - 0.001), ballAt(0))).toBeLessThan(0.05);
  });
});
