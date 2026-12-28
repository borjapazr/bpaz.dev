import { describe, expect, it } from 'vitest';

import { chair, hairdresserAt, shiftAt, welcomes } from './salon.ts';

const seconds = Array.from({ length: 700 }, (_, step) => step / 10);

describe('who has the hairdresser’s', () => {
  it('opens in the morning, stops for lunch and closes in the evening', () => {
    expect([8, 11, 14, 17, 22].map((hour) => shiftAt(hour, 0))).toEqual([
      'closed',
      'cuts',
      'waits',
      'cuts',
      'closed',
    ]);
    expect(shiftAt(11, 0.8)).toBe('waits');
    expect(hairdresserAt('closed', 0)).toBeNull();
  });

  it('goes round the chair and never through it', () => {
    const away = seconds.map((second) => {
      const her = hairdresserAt('cuts', second);
      return Math.hypot((her?.x ?? 0) - chair.x, (her?.z ?? 0) - chair.z);
    });
    expect(Math.min(...away)).toBeGreaterThan(0.5);
    expect(Math.max(...away)).toBeLessThan(0.9);
  });

  it.each(['cuts', 'waits'] as const)(
    'always has both arms somewhere, with nobody there: %s',
    (shift) => {
      for (const second of seconds) {
        const her = hairdresserAt(shift, second);
        if (!her) throw new Error('She is not there');
        const visitor = { glance: { yaw: 0, pitch: 0 }, away: 99, sinceTouched: Infinity };
        const { left, right } = welcomes(her, visitor, second).pose;
        expect([...left, ...right].every(Number.isFinite)).toBe(true);
      }
    },
  );

  it('puts the scissors away to say hello', () => {
    const her = hairdresserAt('cuts', 3);
    if (!her) throw new Error('She is not there');
    const hello = welcomes(her, { glance: { yaw: 0.3, pitch: 0 }, away: 5, sinceTouched: 1.6 }, 3);
    expect(hello.snip).toBeCloseTo(0);
    expect(hello.pose.yaw).toBeCloseTo(0.3);
  });
});
