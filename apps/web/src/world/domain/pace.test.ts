import { describe, expect, it } from 'vitest';

import { createPace, type Situation } from './pace.ts';
import { lowestSharpness } from './sharpness.ts';

const still: Situation = { loading: false, changed: false };
const moving: Situation = { loading: false, changed: true };
const loading: Situation = { loading: true, changed: false };

const turns = (count: number, turn: () => boolean) =>
  Array.from({ length: count }, turn).filter(Boolean).length;

const sharpnessWith = (cost: number) => {
  const pace = createPace(1.75);
  pace.expect(cost);
  return pace.sharpness;
};

describe('the pace of the world (PRF-01)', () => {
  it('draws every turn, as sharp as it can, on a machine that keeps up', () => {
    const pace = createPace(2);
    expect(turns(300, () => pace.shouldDraw(0.0166, still))).toBe(300);
    expect(pace.sharpness).toBe(2);
  });

  it('rests in a hand when nobody moves the map, and wakes up at once (PRF-07)', () => {
    const quiet: Situation = { ...still, quiet: true };
    const [phone, computer] = [createPace(1.75, true), createPace(2)];
    expect(turns(120, () => phone.shouldDraw(1 / 60, quiet))).toBe(60);
    expect(turns(120, () => computer.shouldDraw(1 / 60, quiet))).toBe(120);
    phone.shouldDraw(1 / 60, moving);
    expect(turns(60, () => phone.shouldDraw(1 / 60, moving))).toBe(60);
    // Resting is not being quick: it does not ask for more dots
    expect(phone.sharpness).toBe(1.75);
  });

  it('rests more when it has been left alone for a while', () => {
    const quiet: Situation = { ...still, quiet: true };
    const phone = createPace(1.75, true);
    turns(60 * 21, () => phone.shouldDraw(1 / 60, quiet));
    expect(turns(60, () => phone.shouldDraw(1 / 60, quiet))).toBe(20);
    phone.shouldDraw(1 / 60, moving);
    expect(turns(60, () => phone.shouldDraw(1 / 60, moving))).toBe(60);
  });

  it('is as sharp as it can be when it is still, whatever happened while it was arriving (PRF-13)', () => {
    const quiet: Situation = { ...still, quiet: true };
    const phone = createPace(1.75, true);
    // Its first drawings are dear, and then it stumbles while everybody arrives
    phone.expect(0.04);
    turns(12, () => phone.shouldDraw(0.2, loading));
    turns(20, () => phone.shouldDraw(0.2, moving));
    expect(phone.sharpness).toBeLessThan(1);
    // Two seconds with nobody touching it
    turns(150, () => phone.shouldDraw(1 / 60, quiet));
    expect(phone.sharpness).toBe(1.75);
  });

  it('does not draw a hundred and twenty times a second in a hand', () => {
    const phone = createPace(1.75, true);
    expect(turns(120, () => phone.shouldDraw(1 / 120, moving))).toBe(60);
    expect(turns(90, () => phone.shouldDraw(1 / 90, moving))).toBe(90);
  });

  it('loses sharpness on a slow machine, but keeps drawing', () => {
    const pace = createPace(2);
    const costOfItsDots = () => 0.008 + 0.032 * (pace.sharpness / 2) ** 2;
    expect(turns(300, () => pace.shouldDraw(costOfItsDots(), still))).toBe(300);
    expect(pace.sharpness).toBeLessThan(1.6);
    expect(pace.sharpness).toBeGreaterThan(lowestSharpness);
  });

  it('leaves room for loading when it is overwhelmed', () => {
    const pace = createPace(1);
    turns(6, () => pace.shouldDraw(0.3, loading));
    expect(turns(100, () => pace.shouldDraw(0.02, loading))).toBeLessThan(6);
  });

  it('needs two hopeless drawings, not five, to understand that it is overwhelmed', () => {
    const pace = createPace(1);
    turns(3, () => pace.shouldDraw(4, loading));
    expect(pace.overwhelmed).toBe(true);
  });

  it('only draws what changes where there is no card', () => {
    const pace = createPace(1);
    turns(6, () => pace.shouldDraw(3, still));
    expect(pace.hopeless).toBe(true);
    expect(turns(500, () => pace.shouldDraw(0.02, still))).toBe(0);
    expect(pace.shouldDraw(0.02, moving)).toBe(true);
  });

  it('never leaves the map still for a bad moment (PRF-12)', () => {
    const pace = createPace(1.75, true);
    // Everybody arrives at once, and a phone stumbles
    turns(8, () => pace.shouldDraw(0.25, still));
    expect(pace.overwhelmed).toBe(true);
    expect(pace.hopeless).toBe(false);
    // Nobody touches the map, and what moves on it goes on moving
    expect(turns(100, () => pace.shouldDraw(0.03, still))).toBeGreaterThan(60);
    // At thirty drawings a second it is a good phone, and not a machine that gives up
    expect(pace.overwhelmed).toBe(false);
  });

  it('leaves the page as much time as a drawing takes, and draws once what changed meanwhile', () => {
    const pace = createPace(1);
    turns(6, () => pace.shouldDraw(0.4, moving));
    // Wait for the next one, and see what it cost
    while (!pace.shouldDraw(0.02, moving));
    expect(pace.shouldDraw(0.4, moving)).toBe(false);
    const drawn = turns(100, () => pace.shouldDraw(0.02, moving));
    expect(drawn).toBeGreaterThan(0);
    expect(drawn).toBeLessThan(100);
  });

  it('takes one stall for a pause, and two in a row for a slow machine', () => {
    const pace = createPace(1);
    expect([0.016, 0.8, 0.016].map((seconds) => pace.step(seconds))).toEqual([0.016, 0.1, 0.016]);
    expect([0.3, 0.3, 0.3].map((seconds) => pace.step(seconds))).toEqual([0.1, 0.3, 0.3]);
    // Somebody comes back to the tab the day after
    expect(pace.step(90_000)).toBeLessThan(1);
  });

  it('starts with what the card can do, if it has been measured before (WLD-01)', () => {
    expect(sharpnessWith(0.006)).toBe(1.75);
    expect(sharpnessWith(0.022)).toBeLessThan(1.3);
    expect(sharpnessWith(0.022)).toBeGreaterThan(1);
    expect(sharpnessWith(0.2)).toBe(lowestSharpness);
  });

  it('and does not begin a scene that it could not finish', () => {
    const [weak, hopeless] = [createPace(1.75), createPace(1.75)];
    weak.expect(0.08);
    hopeless.expect(1.2);
    expect([weak.overwhelmed, hopeless.overwhelmed]).toEqual([false, true]);
  });

  it('does not leave the map still for what it cost to get ready (PRF-12)', () => {
    const phone = createPace(1.75, true);
    // The last rehearsal was the worst moment of its life, and nothing has been drawn since then
    phone.expect(1.3);
    phone.askAgain();
    expect(phone.isInDoubt).toBe(true);
    // It is asked at once, also when nobody touches the map
    expect(turns(5, () => phone.shouldDraw(1 / 60, { ...still, quiet: true }))).toBe(5);
    expect(phone.isInDoubt).toBe(false);
    expect(phone.hopeless).toBe(false);
  });

  it.each([
    ['one after another', [2, 2]],
    // The bill comes one turn late
    ['with one on time between them', [0.02, 2, 0.02, 2]],
  ])('and knows a machine with no card when it sees two of its drawings, %s', (_, costs) => {
    const pace = createPace(1);
    pace.expect(1.3);
    pace.askAgain();
    pace.shouldDraw(0.02, still);
    for (const cost of costs) pace.shouldDraw(cost, still);
    expect(pace.isInDoubt).toBe(false);
    expect(pace.hopeless).toBe(true);
  });

  it('never stays in doubt, and has none about who keeps up', () => {
    const [slow, good] = [createPace(1), createPace(1)];
    slow.expect(1.3);
    slow.askAgain();
    turns(6, () => slow.shouldDraw(0.6, still));
    expect([slow.isInDoubt, slow.hopeless]).toEqual([false, false]);
    good.expect(0.01);
    good.askAgain();
    expect(good.isInDoubt).toBe(false);
  });

  it('comes back when the bad moment is over', () => {
    const pace = createPace(1);
    turns(6, () => pace.shouldDraw(0.3, moving));
    turns(120, () => pace.shouldDraw(0.0166, moving));
    expect(pace.shouldDraw(0.0166, still)).toBe(true);
  });

  it('a stall while a piece arrives is not a slow machine', () => {
    const pace = createPace(2);
    for (let piece = 0; piece < 17; piece++) {
      pace.shouldDraw(0.2, loading);
      turns(10, () => pace.shouldDraw(0.0166, loading));
    }
    expect(pace.sharpness).toBe(2);
    expect(pace.shouldDraw(0.0166, loading)).toBe(true);
  });
});
