import { describe, expect, it } from 'vitest';

import { fansOf, nearnessTo, pitch, stadiums, waveAt } from './stadiums.ts';

describe.each(stadiums)('the stands of $name (LIF-18)', (stadium) => {
  const fans = fansOf(stadium);

  it('have hundreds of people, and some free seats', () => {
    expect(fans.length).toBeGreaterThan(250);
    expect(fans.length).toBeLessThan(620);
  });

  it('have nobody on the pitch, and everybody looks at it', () => {
    for (const { x, z, turn } of fans) {
      expect(Math.abs(x) > pitch.long || Math.abs(z) > pitch.wide).toBe(true);
      // One step ahead they are nearer to the grass
      const next = { x: x + Math.sin(turn) * 0.3, z: z + Math.cos(turn) * 0.3 };
      expect(Math.max(Math.abs(next.x) / pitch.long, Math.abs(next.z) / pitch.wide)).toBeLessThan(
        Math.max(Math.abs(x) / pitch.long, Math.abs(z) / pitch.wide),
      );
    }
  });

  it('have nobody on top of anybody', () => {
    for (const [index, one] of fans.entries()) {
      for (const other of fans.slice(index + 1)) {
        const away = Math.hypot(one.x - other.x, one.y - other.y, one.z - other.z);
        expect(away).toBeGreaterThan(0.13);
      }
    }
  });

  it('have the same people in every visit', () => {
    expect(fansOf(stadium)).toEqual(fans);
  });

  it('are quiet when nobody is near', () => {
    expect(nearnessTo(stadium, stadium.at)).toBe(1);
    expect(nearnessTo(stadium, { ...stadium.at, y: 200 })).toBe(0);
  });
});

describe('the wave of the stands (LIF-18)', () => {
  it('goes round once, now and then, without jumps', () => {
    const minute = Array.from({ length: 3400 }, (_, index) => waveAt(index / 100));
    const angles = minute.filter((angle) => angle !== null);
    expect(angles.length / minute.length).toBeLessThan(0.3);
    expect(Math.min(...angles)).toBeCloseTo(-Math.PI, 1);
    expect(Math.max(...angles)).toBeCloseTo(Math.PI, 1);
    for (const [index, angle] of angles.entries()) {
      expect(Math.abs(angle - (angles[index - 1] ?? angle))).toBeLessThan(0.02);
    }
  });
});
