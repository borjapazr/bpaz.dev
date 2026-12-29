import { describe, expect, it } from 'vitest';

import { type Flight, flightFrom } from './flight.ts';

const nowhere: Flight = { lasts: 0, steps: [], wings: [] };
const across = flightFrom({ x: -930, y: 0 }) ?? nowhere;

describe('the flight of the magpie (AST-02)', () => {
  it('leaves from where she was and ends where she has to be', () => {
    const { steps, lasts } = flightFrom({ x: 640, y: 210 }) ?? nowhere;
    expect(steps[0]).toMatchObject({ x: 640, y: 210 });
    const last = steps.at(-1) ?? { x: 9, y: 9 };
    expect(Math.hypot(last.x, last.y)).toBeLessThan(0.001);
    expect(lasts).toBeLessThan(1500);
  });

  it('goes in an arc, over the straight line, and only bends her legs under it', () => {
    const { steps } = flightFrom({ x: -500, y: -200 }) ?? nowhere;
    const over = steps.map(({ x, y }) => (x / -500) * -200 - y);
    expect(Math.max(...over)).toBeGreaterThan(60);
    expect(Math.min(...over)).toBeGreaterThan(-3.1);
  });

  it('neither starts nor stops at once: the first and the last steps are the shortest', () => {
    const far = across.steps
      .slice(1)
      .map(({ x, y }, index) =>
        Math.hypot(x - (across.steps[index]?.x ?? 0), y - (across.steps[index]?.y ?? 0)),
      );
    const fastest = Math.max(...far);
    expect(Math.max(...far.slice(0, 4))).toBeLessThan(fastest / 4);
    expect(Math.max(...far.slice(-4))).toBeLessThan(fastest / 4);
  });

  it('gathers strength before she jumps, and her knees take the landing', () => {
    const tall = across.steps.map((step) => step.tall);
    const middle = Math.floor(tall.length / 2);
    expect(Math.min(...tall.slice(0, middle))).toBeLessThan(0.9);
    expect(tall[middle]).toBe(1);
    expect(Math.min(...tall.slice(middle))).toBeLessThan(0.96);
    expect(tall.at(-1)).toBeCloseTo(1);
  });

  it('beats her wings to leave, lets herself go, and beats them again to stop', () => {
    const { wings } = across;
    const downs = wings.flatMap((open, step) =>
      open < -0.3 && open <= (wings[step - 1] ?? 1) && open < (wings[step + 1] ?? 1)
        ? [step / wings.length]
        : [],
    );
    expect(downs.filter((at) => at < 0.5).length).toBeGreaterThanOrEqual(3);
    expect(downs.some((at) => at > 0.52 && at < 0.68)).toBe(false);
    expect(downs.some((at) => at > 0.7)).toBe(true);
    // No jump between one picture and the next: at sixty a second there is more than one for each step
    const jumps = wings.slice(1).map((open, step) => Math.abs(open - (wings[step] ?? 0)));
    expect(Math.max(...jumps)).toBeLessThan(0.62);
  });

  it('looks where she goes: her nose goes up when she climbs, on both sides', () => {
    const [right, left] = [across, flightFrom({ x: 930, y: 0 }) ?? nowhere];
    expect(right.steps[12]?.lean).toBeLessThan(-3);
    expect(left.steps[12]?.lean).toBeCloseTo(-(right.steps[12]?.lean ?? 0));
  });

  it('does not open the wings for a step', () => {
    expect(flightFrom({ x: 6, y: -10 })).toBeNull();
  });
});
