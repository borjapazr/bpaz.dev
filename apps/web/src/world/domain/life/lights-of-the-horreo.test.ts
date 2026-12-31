import { placesOnMap } from '@bpaz/map-data';
import { describe, expect, it } from 'vitest';

import { comingOnBetween, glowOf, horreoLights, inks, lights } from './lights-of-the-horreo.ts';

const everyLight = lights.map((_, index) => index);
const frames = (seconds: number) => Array.from({ length: seconds * 30 }, (_, frame) => frame / 30);

describe('the lights of the hórreo (LIF-17)', () => {
  it('are in front of its boards, on both sides', () => {
    const { x, z } = placesOnMap.horreo.wide;
    for (const light of lights) {
      expect(Math.hypot(light.x - x, light.z - z)).toBeLessThan(2);
      expect(light.y).toBeGreaterThan(5.6);
      expect(light.y).toBeLessThan(6.35);
      const out =
        (light.x - horreoLights.x) * light.outwards.x +
        (light.z - horreoLights.z) * light.outwards.z;
      expect(out).toBeCloseTo(0.535, 3);
    }
    const sides = [1, -1].map((side) => lights.filter(({ outwards }) => outwards.z * side > 0));
    for (const side of sides) expect(side.length).toBeGreaterThan(28);
  });

  it('are of colours, and none of them is most of the wall', () => {
    for (const ink of inks) {
      const part = lights.filter((light) => light.ink === ink).length / lights.length;
      expect(part).toBeGreaterThan(0.03);
      expect(part).toBeLessThan(0.45);
    }
  });

  it('come on and go out little by little: nothing in the wall blinks', () => {
    for (const index of everyLight) {
      const glows = frames(60).map((seconds) => glowOf(index, seconds));
      const jumps = glows.map((glow, frame) => Math.abs(glow - (glows[frame - 1] ?? glow)));
      expect(Math.max(...jumps)).toBeLessThan(0.05);
      expect(Math.min(...glows)).toBeGreaterThan(0.1);
      expect(Math.max(...glows)).toBeLessThanOrEqual(1);
      // And none of them is only there to be looked at
      expect(Math.max(...glows) - Math.min(...glows)).toBeGreaterThan(0.8);
    }
  });

  it('are never all on nor all out', () => {
    for (const seconds of frames(120)) {
      const lit = everyLight.filter((index) => glowOf(index, seconds) > 0.6).length / lights.length;
      expect(lit).toBeGreaterThan(0.35);
      expect(lit).toBeLessThan(0.88);
    }
  });

  it('say that they come on when they do, some times in each second', () => {
    let said = 0;
    for (const [frame, seconds] of frames(120).entries()) {
      if (frame === 0) continue;
      comingOnBetween(seconds - 1 / 30, seconds, (index) => {
        said += 1;
        expect(glowOf(index, seconds + 0.9)).toBeGreaterThan(glowOf(index, seconds - 0.6));
      });
    }
    expect(said / 120).toBeGreaterThan(1.4);
    expect(said / 120).toBeLessThan(5);
  });
});
