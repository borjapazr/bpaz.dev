import { describe, expect, it } from 'vitest';

import { add, lengthOf } from '../vector.ts';
import {
  ballAt,
  ballRadius,
  type Brother,
  goal,
  knocks,
  meadow,
  playerAt,
  roundTakes,
  tall,
  touches,
} from './game.ts';
import { footOf } from './pose.ts';

const step = 1 / 60;
const round = Array.from({ length: Math.floor(roundTakes / step) }, (_, frame) => frame * step);
const brothers = ['mauro', 'borja'] as const satisfies readonly Brother[];
const apart = (a: Parameters<typeof add>[0], b: Parameters<typeof add>[1]) =>
  lengthOf(add(a, b, -1));

describe('the football of the two brothers', () => {
  it('stays on the meadow, and nobody goes through anybody', () => {
    for (const seconds of round) {
      const [mauro, borja] = [playerAt('mauro', seconds), playerAt('borja', seconds)];
      for (const { x, z } of [mauro, borja]) {
        expect(Math.abs(x), `at ${seconds}`).toBeLessThan(meadow.wide / 2);
        expect(Math.abs(z), `at ${seconds}`).toBeLessThan(meadow.deep / 2);
      }
      const gap = Math.hypot(mauro.x - borja.x, mauro.z - borja.z);
      expect(gap, `at ${seconds}`).toBeGreaterThan(0.45);
    }
  });

  it('has a ball that never sinks and never jumps from one place to another', () => {
    for (const seconds of round) {
      const ball = ballAt(seconds);
      expect(ball.y, `at ${seconds}`).toBeGreaterThan(ballRadius - 0.001);
      expect(apart(ball, ballAt(seconds + step)), `at ${seconds}`).toBeLessThan(0.12);
    }
  });

  it('goes between the jumpers once, along the grass, and it is Mauro who scores', () => {
    const scored = round.filter((seconds) => {
      const [ball, next] = [ballAt(seconds), ballAt(seconds + step)];
      return ball.z >= goal.z && next.z < goal.z;
    });
    expect(scored).toHaveLength(1);
    const { x, y } = ballAt(scored[0] ?? 0);
    expect(Math.abs(x)).toBeLessThan(goal.wide / 2 - 0.2);
    expect(y).toBeCloseTo(ballRadius);
    expect(scored[0]).toBeGreaterThan(touches.shot.at);
    expect(scored[0]).toBeLessThan(touches.shot.stops);
  });

  it('goes under Borja, with a leg on each side of it', () => {
    const at = round.find((seconds) => {
      const [ball, him] = [ballAt(seconds), playerAt('borja', seconds)];
      return seconds > touches.nutmeg.at && ball.z < him.z;
    });
    if (at === undefined) throw new Error('It never goes past him');
    const [ball, him] = [ballAt(at), playerAt('borja', at)];
    const feet = [footOf(him, 'left', tall.borja), footOf(him, 'right', tall.borja)] as const;
    expect(Math.min(feet[0].x, feet[1].x)).toBeLessThan(ball.x - ballRadius);
    expect(Math.max(feet[0].x, feet[1].x)).toBeGreaterThan(ball.x + ballRadius);
  });

  it('is only sent away by a foot that is there', () => {
    for (const who of brothers) {
      for (const [at, foot] of touches.juggled[who]) {
        const reach = apart(ballAt(at), footOf(playerAt(who, at), foot, tall[who]));
        expect(reach, `${who} at ${at}`).toBeLessThan(0.12);
      }
    }
    for (const at of [touches.nutmeg.at, touches.shot.at]) {
      const reach = apart(ballAt(at), footOf(playerAt('mauro', at), 'right', tall.mauro));
      expect(reach, `Mauro at ${at}`).toBeLessThan(0.3);
    }
  });

  it('sounds in the order in which it happens', () => {
    const times = knocks.map(([at]) => at);
    expect(times).toEqual(times.toSorted((a, b) => a - b));
  });

  it('ends as it begins', () => {
    for (const who of brothers) {
      const [end, start] = [playerAt(who, roundTakes - 0.001), playerAt(who, 0)];
      expect(apart(end, start)).toBeLessThan(0.02);
    }
    expect(apart(ballAt(roundTakes - 0.001), ballAt(0))).toBeLessThan(0.05);
  });
});
