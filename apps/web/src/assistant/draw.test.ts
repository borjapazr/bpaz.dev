import { siteTexts } from '@bpaz/content';
import { describe, expect, it } from 'vitest';

import { createDraw } from './draw.ts';

describe('what Jen says while she looks', () => {
  it.each(Object.entries(siteTexts))(
    'has a lot to say, and all of it different: %s',
    (_, { jen }) => {
      expect(jen.thinking.length).toBeGreaterThanOrEqual(24);
      expect(new Set(jen.thinking).size).toBe(jen.thinking.length);
    },
  );

  it('says them all before it repeats one, and never the same twice in a row', () => {
    const all = ['a', 'b', 'c', 'd', 'e'];
    const draw = createDraw();
    const said = Array.from({ length: 60 }, () => draw(all));
    expect(new Set(said.slice(0, 5)).size).toBe(5);
    expect(said.every((one, index) => one !== said[index - 1])).toBe(true);
  });

  it('is not always the same order', () => {
    const all = siteTexts.es.jen.thinking;
    const orders = Array.from({ length: 5 }, () => {
      const draw = createDraw();
      return Array.from({ length: 6 }, () => draw(all)).join();
    });
    expect(new Set(orders).size).toBeGreaterThan(1);
  });
});
