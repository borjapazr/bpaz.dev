import { readFileSync } from 'node:fs';
import path from 'node:path';

import { emblems } from '@bpaz/contracts';
import { buoysOnMap, fartherBuoys } from '@bpaz/map-data';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { type Afloat, launch } from './buoys.ts';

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

  it('keeps the six of the drawing in their place while they wait', () => {
    const buoys = launch([article(0, 'lamp')], today);
    expect(buoys.map(({ emblem }) => emblem)).toEqual([...emblems]);
    expect(buoys.filter((buoy) => buoy.article === null)).toHaveLength(5);
  });

  it('has room for twelve, and the rest are in the list', () => {
    const many = Array.from({ length: 20 }, (_, number) => article(number));
    const buoys = launch(many, today);
    expect(buoys).toHaveLength(12);
    expect(buoys.every((buoy) => buoy.article !== null)).toBe(true);
  });

  it('loses its paint with the years', () => {
    const [recent, old] = launch([article(0), { ...article(1), published: '2022-01-01' }], today);
    expect(recent?.wear).toBeLessThan(0.05);
    expect(old?.wear).toBe(1);
  });

  it('is never in the way of a boat, nor against another buoy (LIF-05)', () => {
    const file = path.join(import.meta.dirname, '../../../../public/world/routes.json');
    const { boats } = z
      .object({ boats: z.array(z.object({ points: z.array(z.number()) })) })
      .parse(JSON.parse(readFileSync(file, 'utf8')));
    const water = boats.flatMap(({ points }) => {
      const way = Array.from({ length: points.length / 3 }, (_, index) => ({
        x: (points[index * 3] ?? 0) / 100,
        z: (points[index * 3 + 2] ?? 0) / 100,
      }));
      // A point every so often between one corner and the next
      return way.slice(1).flatMap((to, index) => {
        const from = way[index] ?? to;
        return Array.from({ length: 60 }, (_, step) => ({
          x: from.x + ((to.x - from.x) * step) / 60,
          z: from.z + ((to.z - from.z) * step) / 60,
        }));
      });
    });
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
