import { describe, expect, it } from 'vitest';

import { inside, round, simplify } from './hand.ts';
import type { OnSheet } from './vector.ts';

const wave = Array.from({ length: 60 }, (_, index): OnSheet => [index, Math.sin(index / 6) * 8]);

describe('the hand that draws the plan', () => {
  it('leaves out the points that a straight line does not need', () => {
    expect(
      simplify(
        [
          [0, 0],
          [1, 0],
          [2, 0],
          [3, 0],
        ],
        0.2,
      ),
    ).toEqual([
      [0, 0],
      [3, 0],
    ]);
    expect(simplify(wave, 0.3).length).toBeLessThan(wave.length / 2);
  });

  it('takes the steps away without moving the ends', () => {
    const steps: OnSheet[] = [
      [0, 0],
      [1, 0],
      [1, 1],
      [2, 1],
      [2, 2],
    ];
    const line = round(steps, 1);
    expect([line[0], line.at(-1)]).toEqual([
      [0, 0],
      [2, 2],
    ]);
    expect(line[2]).toEqual([4 / 3, 2 / 3]);
  });

  it('cuts what goes on in the next sheet exactly where the sheet ends', () => {
    expect(
      inside(
        [
          [-10, 0],
          [10, 20],
        ],
        0,
        100,
      ),
    ).toEqual([
      [
        [0, 10],
        [10, 20],
      ],
    ]);
    expect(
      inside(
        [
          [-10, 0],
          [10, 20],
          [-10, 40],
        ],
        0,
        100,
      ),
    ).toHaveLength(1);
    expect(
      inside(
        [
          [-10, 0],
          [-5, 20],
        ],
        0,
        100,
      ),
    ).toEqual([]);
  });
});
