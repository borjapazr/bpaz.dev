import { describe, expect, it } from 'vitest';

import { createMatch, type Moment, teamSize } from './match.ts';

const pitch = { long: 2.6, wide: 1.65 };
const step = 1 / 30;

/** Some minutes of a match, frame by frame. */
function watch(seed: number, minutes: number) {
  const match = createMatch(pitch, seed);
  const heard: Moment[] = [];
  let [fastest, out, crowded, farthest] = [0, 0, 0, 0];
  let last = match.players.map(({ x, z }) => ({ x, z }));
  let ballWas = { x: match.ball.x, z: match.ball.z };
  for (let frame = 0; frame < minutes * 60 * 30; frame++) {
    heard.push(...match.play(step));
    for (const [index, { x, z }] of match.players.entries()) {
      const before = last[index] ?? { x, z };
      fastest = Math.max(fastest, Math.hypot(x - before.x, z - before.z) / step);
      if (Math.abs(x) > pitch.long || Math.abs(z) > pitch.wide) out++;
    }
    farthest = Math.max(
      farthest,
      Math.hypot(match.ball.x - ballWas.x, match.ball.z - ballWas.z) / step,
    );
    ballWas = { x: match.ball.x, z: match.ball.z };
    const near = match.players.filter(
      ({ x, z }) => Math.hypot(x - match.ball.x, z - match.ball.z) < 0.5,
    );
    if (near.length > 6 && near.every(({ cheers }) => cheers < 0.1)) crowded++;
    last = match.players.map(({ x, z }) => ({ x, z }));
  }
  return { match, heard, fastest, out, crowded, farthest };
}

const count = (heard: readonly Moment[], what: Moment) =>
  heard.filter((one) => one === what).length;

describe('a football match (LIF-18)', () => {
  it('has passes all the time, and a goal now and then', () => {
    const { heard, match } = watch(3, 10);
    expect(count(heard, 'kick') / 10).toBeGreaterThan(18);
    expect(count(heard, 'kick') / 10).toBeLessThan(60);
    expect(count(heard, 'goal')).toBeGreaterThan(2);
    expect(count(heard, 'goal')).toBeLessThan(30);
    expect(count(heard, 'miss')).toBeGreaterThan(count(heard, 'goal') * 0.8);
    expect(match.score[0] + match.score[1]).toBe(count(heard, 'goal'));
    // One to begin, and one after each goal
    expect(Math.abs(count(heard, 'whistle') - count(heard, 'goal') - 1)).toBeLessThanOrEqual(1);
  });

  it('is played by people: nobody runs like a car nor leaves the pitch', () => {
    const { fastest, out, crowded, farthest } = watch(7, 5);
    // The one that throws himself is the fastest of all
    expect(fastest).toBeLessThan(3.4);
    expect(out).toBe(0);
    expect(farthest).toBeLessThan(9);
    // And it is not a school yard, with everybody after the ball
    expect(crowded).toBeLessThan(5 * 60 * 30 * 0.02);
  });

  it('can be won by any of them', () => {
    const wins = Array.from({ length: 12 }, (_, seed) => watch(seed, 4).match.score);
    expect(wins.some(([one, other]) => one > other)).toBe(true);
    expect(wins.some(([one, other]) => other > one)).toBe(true);
  });

  it('makes them jump when there is a goal, and only those who have scored', () => {
    const match = createMatch(pitch, 5);
    let isGoal = false;
    for (let frame = 0; frame < 30 * 600 && !isGoal; frame++)
      isGoal = match.play(step).includes('goal');
    expect(isGoal).toBe(true);
    for (let frame = 0; frame < 30; frame++) match.play(step);
    const [one, other] = [0, teamSize].map((first) =>
      match.players.slice(first, first + teamSize - 1).map(({ cheers }) => cheers),
    );
    const happy = [one ?? [], other ?? []].map((team) => Math.min(...team));
    expect(Math.max(...happy)).toBeGreaterThan(0.9);
    expect(Math.min(...happy)).toBeLessThan(0.1);
    expect(match.noise).toBeGreaterThan(0.8);
  });

  it('is the same one for whoever has the same luck', () => {
    expect(watch(11, 1).match.ball).toEqual(watch(11, 1).match.ball);
  });
});
