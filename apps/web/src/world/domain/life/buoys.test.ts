import { buoysOnMap, fartherBuoys } from '@bpaz/map-data';
import { describe, expect, it } from 'vitest';

import { type Afloat, launch } from './buoys.ts';
import { travellersOf } from './voyage.ts';

const today = new Date('2026-12-27');
const article = (number: number, emblem: Afloat['emblem'] = 'graph'): Afloat => ({
  slug: `article-${number}`,
  title: `Article ${number}`,
  emblem,
  published: `2026-${String(12 - (number % 12)).padStart(2, '0')}-01`,
});

describe('one buoy for each article', () => {
  it('puts the newest next to the lighthouse, with its own emblem', () => {
    const [first, second] = launch([article(3, 'rack'), article(0, 'cursor')], today);
    expect(first).toMatchObject({ article: 'article-0', emblem: 'cursor', x: buoysOnMap[0]?.x });
    expect(second).toMatchObject({ article: 'article-3', emblem: 'rack', x: buoysOnMap[1]?.x });
  });

  it('leaves the rest of the sea empty: a buoy that waits for an article is a promise', () => {
    expect(launch([article(0, 'lamp')], today)).toHaveLength(1);
    expect(launch([], today)).toEqual([]);
  });

  it('has room for twelve, and the rest are in the list', () => {
    const many = Array.from({ length: 20 }, (_, number) => article(number));
    const buoys = launch(many, today);
    expect(buoys).toHaveLength(12);
  });

  it('loses its paint with the years', () => {
    const [recent, old] = launch([article(0), { ...article(1), published: '2022-01-01' }], today);
    expect(recent?.wear).toBeLessThan(0.05);
    expect(old?.wear).toBe(1);
  });

  it('is never in the way of a boat, nor against another buoy (LIF-05)', () => {
    const water = travellersOf().flatMap(({ voyage: { way } }) =>
      Array.from({ length: Math.ceil(way.length) }, (_, metres) => way.at(metres)),
    );
    const all = [...buoysOnMap, ...fartherBuoys];
    const inTheWay = all.filter((buoy) =>
      water.some((spot) => Math.hypot(spot.x - buoy.x, spot.z - buoy.z) < 5),
    );
    expect(inTheWay).toEqual([]);
    const tooClose = all.filter((buoy) =>
      all.some((other) => other !== buoy && Math.hypot(other.x - buoy.x, other.z - buoy.z) < 8),
    );
    expect(tooClose).toEqual([]);
  });
});
