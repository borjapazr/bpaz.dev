import { describe, expect, it } from 'vitest';

import { sunAt } from '../hours.ts';
import {
  beats,
  doubloon,
  galleonShot,
  galleonTakes,
  isSeaFree,
  openAt,
  sailsAt,
  splashesBetween,
  stoneAt,
  stonesCount,
} from './galleon.ts';

const screen = (isTall: boolean) => ({ isTall, moon: { x: 0, y: 0, z: -1 } });
const inside = { x: -32, z: 26.6 };
const seconds = (from: number, to: number, step = 0.25) =>
  Array.from({ length: Math.round((to - from) / step) }, (_, index) => from + index * step);

// How far it is from the line that goes from the bottom of the cave to the sea
const asideOf = ({ x, z }: { x: number; z: number }) =>
  Math.abs((x - inside.x) * 0.2675 + (z - inside.z) * 0.9636);

describe('the galleon that hid in the cave (LIF-06)', () => {
  it('waits in the dark until the music says so, and never goes back', () => {
    expect(sailsAt(beats.comesOut).x).toBeCloseTo(sailsAt(0).x);
    const ways = seconds(beats.comesOut, galleonTakes).map((at) => sailsAt(at));
    for (const [index, { x }] of ways.entries()) {
      expect(x).toBeLessThanOrEqual((ways[index - 1] ?? { x: Infinity }).x + 0.01);
    }
  });

  it('goes through the middle of the mouth, and opens its sails when it is outside', () => {
    for (const at of seconds(beats.comesOut, beats.opensSails)) {
      expect(asideOf(sailsAt(at))).toBeLessThan(0.6);
    }
    expect(openAt(beats.opensSails, 0)).toBe(0);
    expect(sailsAt(beats.opensSails + 0.5).x).toBeLessThan(-34);
    expect(openAt(beats.alongside + 1, 4)).toBe(1);
  });

  it('ends in front of the sun', () => {
    const last = galleonShot(beats.ends, screen(false));
    if (!last) throw new Error('There is no last shot');
    const { view } = last;
    // The eye looks to the other side of where it is
    const looks = Math.atan2(-Math.sin(view.azimuth), Math.cos(view.azimuth));
    const { x, z } = sunAt(0.97);
    expect(Math.abs(looks - Math.atan2(x, -z))).toBeLessThan(0.03);
  });

  it('is seen from over the water and from farther than a metre, on any screen', () => {
    for (const isTall of [false, true]) {
      for (const at of seconds(0, beats.ends)) {
        const { view } = galleonShot(at, screen(isTall)) ?? {};
        if (!view) throw new Error(`Nobody looks at second ${String(at)}`);
        expect(view.distance).toBeGreaterThan(1.2);
        expect(view.y + Math.sin(view.elevation) * view.distance).toBeGreaterThan(0.8);
      }
      expect(galleonShot(beats.ends + 0.1, screen(isTall))).toBeNull();
    }
    expect(galleonShot(0, screen(false))?.view.y).toBeLessThan(doubloon.y);
  });

  it('wakes the cave up: what comes loose falls into the water, once', () => {
    const all = Array.from({ length: stonesCount }, (_, index) => index);
    expect(all.every((index) => stoneAt(beats.trembles - 0.1, index) === null)).toBe(true);
    expect(all.some((index) => stoneAt(beats.trembles + 1.5, index) !== null)).toBe(true);
    const falls = seconds(0, galleonTakes).flatMap((at) => splashesBetween(at, at + 0.25));
    expect(falls).toHaveLength(stonesCount);
  });

  it('does not come out if there is a boat in its way', () => {
    expect(isSeaFree(() => [])).toBe(true);
    expect(isSeaFree(() => [{ x: -44, z: 30 }])).toBe(false);
    expect(isSeaFree(() => [{ x: 0, z: 60 }])).toBe(true);
  });
});
