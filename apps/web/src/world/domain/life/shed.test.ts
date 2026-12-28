import { describe, expect, it } from 'vitest';

import { answers, roundOfTheBucket, weldsFrom, workAt, workerAt } from './shed.ts';

const minutes = Array.from({ length: 24 * 4 }, (_, quarter) => quarter / 4);
const seconds = Array.from({ length: 900 }, (_, step) => step / 10);

describe('who works in the shed', () => {
  it('has something to do at every hour, and sleeps at night', () => {
    expect(minutes.filter((hour) => workAt(hour, 0) === 'sleeps')).toHaveLength(6 * 4);
    expect(workAt(11, 0)).toBe('welds');
    expect(workAt(23, 0)).toBe('welds');
    expect(workerAt('sleeps', 0)).toBeNull();
  });

  it('does not go out with a bucket when it rains', () => {
    expect(workAt(8, 0)).toBe('carries');
    expect(minutes.map((hour) => workAt(hour, 1))).not.toContain('carries');
  });

  it('lifts his mask to look at what he has done, and lets it down to weld', () => {
    const masks = seconds.map((second) => workerAt('welds', second)?.mask ?? 0);
    expect(Math.max(...masks)).toBeGreaterThan(0.95);
    expect(Math.min(...masks)).toBeLessThan(0.05);
  });

  it.each(['welds', 'sweeps', 'carries'] as const)(
    'never jumps from one place to another: %s',
    (work) => {
      const steps = seconds.slice(1).map((second) => {
        const [now, before] = [workerAt(work, second), workerAt(work, second - 0.1)];
        return Math.hypot((now?.x ?? 0) - (before?.x ?? 0), (now?.z ?? 0) - (before?.z ?? 0));
      });
      expect(Math.max(...steps)).toBeLessThan(0.16);
    },
  );

  it('comes back to where he took the bucket', () => {
    const [start, end] = [workerAt('carries', 0), workerAt('carries', roundOfTheBucket - 0.01)];
    expect(
      Math.hypot((start?.x ?? 0) - (end?.x ?? 9), (start?.z ?? 0) - (end?.z ?? 9)),
    ).toBeLessThan(0.1);
  });

  it('stops to say hello to who presses him, and goes on', () => {
    const worker = workerAt('welds', 3);
    if (!worker) throw new Error('He is not there');
    const visitor = { glance: { yaw: 0.4, pitch: 0.1 }, away: 6 };
    const hello = answers(worker, { ...visitor, sinceTouched: 1.6 }, 3);
    expect(hello.mask).toBe(1);
    expect(hello.pose.left[0]).toBeGreaterThan(1.5);
    expect(answers(worker, { ...visitor, sinceTouched: Infinity }, 3)).toEqual(worker);
  });

  it('stands on the east of the magpie, near enough', () => {
    expect(weldsFrom.x).toBeGreaterThan(39.4);
    expect(weldsFrom.x).toBeLessThan(40.2);
  });
});
