import { describe, expect, it } from 'vitest';

import { inProportion, toProportion } from './in-proportion.ts';

describe('measures that grow with the screen (DEV-05)', () => {
  it('turns pixels into parts of the letter of the page', () => {
    expect(toProportion('24px')).toBe('1.5rem');
    expect(toProportion('clamp(31px, 3.3vw, 42px)')).toBe('clamp(1.9375rem, 3.3vw, 2.625rem)');
    expect(toProportion('0 -8px 12px')).toBe('0 -0.5rem 0.75rem');
    expect(toProportion('calc(var(--side) - 90px)')).toBe('calc(var(--side) - 5.625rem)');
  });

  it('leaves the thin lines as they are', () => {
    expect(toProportion('2px solid var(--ink)')).toBe('2px solid var(--ink)');
    expect(toProportion('-1px')).toBe('-1px');
  });

  it('does not touch what is quoted nor the address of a picture', () => {
    const drawing = `url("data:image/svg+xml,%3Csvg width='20px'/%3E") 0 100% / 100% 12px no-repeat`;
    expect(toProportion(drawing)).toBe(drawing.replace('12px', '0.75rem'));
  });

  it('leaves what is inside a drawing, which has its own units', () => {
    const hinge = { prop: 'transform-origin', value: '112px 56px' };
    inProportion.Declaration(hinge);
    expect(hinge.value).toBe('112px 56px');
    const nodes = [{ type: 'comment', text: 'In the units of the drawing' }];
    const name = { prop: 'font', value: '800 9.5px sans-serif', parent: { nodes } };
    inProportion.Declaration(name);
    expect(name.value).toBe('800 9.5px sans-serif');
  });

  it('leaves alone the size that all the others are a part of', () => {
    const letter = { prop: 'font-size', value: 'max(16px, 1vw)', parent: { selector: 'html' } };
    inProportion.Declaration(letter);
    expect(letter.value).toBe('max(16px, 1vw)');
  });
});
