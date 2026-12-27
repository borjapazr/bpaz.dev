import { describe, expect, it } from 'vitest';

import { nextStep, oldCode } from './code.ts';

const typing = (...keys: readonly string[]) => keys.reduce((done, key) => nextStep(done, key), 0);

describe('the oldest secret of all', () => {
  it('opens with its ten keys', () => {
    expect(typing(...oldCode)).toBe(oldCode.length);
    expect(typing(...oldCode.map((key) => key.toUpperCase()))).toBe(oldCode.length);
  });

  it('starts again after a mistake', () => {
    expect(typing('ArrowUp', 'ArrowUp', 'ArrowLeft')).toBe(0);
    expect(typing('x', ...oldCode)).toBe(oldCode.length);
  });

  it('forgives whoever presses up once too many', () => {
    expect(typing('ArrowUp', ...oldCode)).toBe(oldCode.length);
    expect(typing('ArrowUp', 'ArrowUp', 'ArrowDown', ...oldCode)).toBe(oldCode.length);
  });
});
