import { describe, expect, it } from 'vitest';

import {
  bendOf,
  blend,
  type End,
  joints,
  jumping,
  legs,
  onRump,
  run,
  sitting,
  type Stance,
  strideAt,
  toeOf,
  turnsOf,
} from './dog.ts';

const whole = Math.PI * 2;
const steps = Array.from({ length: 96 }, (_, index) => (index / 96) * whole);
const toesOf = (stance: Stance) =>
  legs.map((_, index) => toeOf(stance, index, bendOf(stance, index)));

const inTheAir = (effort: number) =>
  steps.filter((step) => run(step, effort).feet.every(({ up }) => up > 0)).length;
/** With a plus, what is in the middle of a leg is behind. */
const sideOf = (end: End, hip: number, knee: number): number => {
  const parts = joints[end];
  const thigh = Math.atan2(parts.knee.on - parts.hip.on, parts.knee.up - parts.hip.up) + hip;
  const shin =
    Math.atan2(parts.heel.on - parts.knee.on, parts.heel.up - parts.knee.up) + hip + knee;
  return Math.sign(Math.sin(shin - thigh));
};

describe('a dog', () => {
  it('has a leg in each corner', () => {
    expect(new Set(legs.map(({ end, side }) => `${end} ${side}`)).size).toBe(4);
  });

  it.each([0.15, 0.5, 1])('puts each foot where she wants to, at %d of her pace', (effort) => {
    for (const step of steps) {
      const stance = run(step, effort);
      for (const [index, toe] of toesOf(stance).entries()) {
        const wanted = stance.feet[index];
        expect(Math.abs(toe.up - (wanted?.up ?? 0))).toBeLessThan(0.02);
        expect(Math.abs(toe.on - (wanted?.on ?? 0))).toBeLessThan(0.025);
      }
    }
  });

  it.each([0.15, 0.5, 1])(
    'does not slide: a foot on the ground goes back as fast as she goes on, at %d',
    (effort) => {
      const each = whole / 960;
      let looked = 0;
      for (const step of steps) {
        const [now, next] = [run(step, effort), run(step + each, effort)];
        for (const [index, foot] of now.feet.entries()) {
          const after = next.feet[index];
          if (!after || foot.up > 0 || after.up > 0) continue;
          looked += 1;
          expect(foot.on - after.on).toBeCloseTo((strideAt(effort) * each) / whole, 5);
        }
      }
      expect(looked).toBeGreaterThan(steps.length);
    },
  );

  it('never puts a foot under the ground, and lifts all of them', () => {
    const heights = steps.map((step) => toesOf(run(step, 1)).map(({ up }) => up));
    for (const [index] of legs.entries()) {
      const own = heights.map((all) => all[index] ?? 0);
      expect(Math.min(...own)).toBeGreaterThan(-0.004);
      expect(Math.max(...own)).toBeGreaterThan(0.07);
    }
  });

  it('flies in a gallop, and always has a foot on the ground at a trot', () => {
    expect(inTheAir(1)).toBeGreaterThan(2);
    expect(inTheAir(0.3)).toBe(0);
  });

  it('bends her elbows backwards and her knees forwards', () => {
    for (const stance of [...steps.map((step) => run(step, 1)), sitting]) {
      for (const [index, { end }] of legs.entries()) {
        const { hip, knee } = bendOf(stance, index);
        expect(sideOf(end, hip, knee)).toBe(sideOf(end, 0, 0));
      }
    }
  });

  it('sits with her rump, her heels and her four feet on the ground', () => {
    expect(Math.abs(onRump(sitting, joints.rump).up)).toBeLessThan(0.02);
    for (const { up } of toesOf(sitting)) expect(Math.abs(up)).toBeLessThan(0.004);
    // Her heel is a palm from the ground when she stands, and on it when she sits
    const { turn } = sitting.feet[2];
    const foot = joints.back.toe.up - joints.back.heel.up;
    const along = joints.back.toe.on - joints.back.heel.on;
    expect(-(foot * Math.cos(turn) - along * Math.sin(turn))).toBeLessThan(0.045);
  });

  it('keeps her nose where it was, and not looking at the sky', () => {
    const { chest, neck, head } = sitting;
    expect(Math.abs(chest + neck + head)).toBeLessThan(0.1);
    for (const step of steps) {
      const one = run(step, 1);
      expect(Math.abs(one.chest + one.neck + one.head)).toBeLessThan(0.15);
    }
  });

  it('sits down and gets up without going through the ground', () => {
    for (let amount = 0; amount <= 1; amount += 0.05) {
      const stance = blend(run(0.4, 0), sitting, amount);
      expect(onRump(stance, joints.rump).up).toBeGreaterThan(-0.02);
      for (const { up } of toesOf(stance)) expect(up).toBeGreaterThan(-0.02);
    }
  });

  it('says what each bone turns by its name, for whoever draws her without the website', () => {
    const turns = turnsOf(sitting);
    // Four of her back, four of her tail and three of each leg
    expect(turns.size).toBe(20);
    expect(turns.get('chest')).toBe(sitting.chest);
    expect(turns.get('shin-left')).toBeCloseTo(bendOf(sitting, 2).knee);
  });

  it('takes her feet with her when she jumps', () => {
    const up = jumping(sitting, 0.2);
    for (const toe of toesOf(up)) expect(toe.up).toBeGreaterThan(0.1);
    expect(jumping(sitting, 0)).toBe(sitting);
  });
});
