import { existsSync } from 'node:fs';
import path from 'node:path';

import { listArticles } from '@bpaz/content';
import { landmarkIds, placeIds } from '@bpaz/contracts';
import { buoysOnMap } from '@bpaz/map-data';
import { describe, expect, it } from 'vitest';

import { lantern, sheet, sheets } from './sheet.ts';
import { buoysOnSheet, closeUps, frameOf, spotOf } from './spots.ts';

describe('what a text can talk about', () => {
  it('has every place, building and buoy on the drawing', () => {
    const lost = [...placeIds, ...landmarkIds, 'buoy-1', 'buoy-6'].filter((id) => {
      const { x, y } = spotOf(id)?.at ?? { x: -1, y: -1 };
      return x < 0 || y < 0 || x > sheets.east.to || y > sheet.height;
    });
    expect(lost).toEqual([]);
  });

  it('is nothing when the page says something unknown', () => {
    expect(spotOf('atlantis')).toBeNull();
    expect(spotOf(undefined)).toBeNull();
  });

  it('tells the building of Plexus from the cathedral, and the CITEXVI from the Teleco (WEB-08)', () => {
    const [plexus, santiago, citexvi, teleco] = ['plexus', 'santiago', 'citexvi', 'teleco'].map(
      (id) => spotOf(id)?.at.x ?? 0,
    );
    expect((plexus ?? 0) - (santiago ?? 0)).toBeGreaterThan(100);
    expect((citexvi ?? 0) - (teleco ?? 0)).toBeGreaterThan(200);
  });

  it('puts the newest buoy next to the lighthouse, and each one before it farther away (WEB-09)', () => {
    const away = buoysOnSheet.map(({ x, y }) => Math.hypot(x - lantern.x, y - lantern.y));
    expect(away[0]).toBeLessThan(140);
    expect(away).toEqual(away.toSorted((one, other) => one - other));
  });

  it('draws the buoys in the order of the articles (WEB-09)', () => {
    const written = listArticles('es', { drafts: false }).slice(0, buoysOnMap.length);
    expect(
      buoysOnMap.slice(0, written.length).map(({ emblem }) => emblem),
      'There is another article, and the drawing has to be made again: docs/contributing/articles.md, "Its buoy"',
    ).toEqual(written.map(({ emblem }) => emblem));
  });

  it('has the picture of everything that it looks at closely, with the sign that it has now', () => {
    const folder = path.join(import.meta.dirname, '../../../public/blueprint/close-ups');
    const missing = closeUps
      .flatMap((id) => spotOf(id)?.picture ?? [])
      .flatMap((picture) => [`${picture}.avif`, `${picture}-big.avif`])
      .filter((file) => !existsSync(path.join(folder, file)));
    expect(missing, 'The picture is made with `mise run world:home`').toEqual([]);
  });

  it('keeps every close-up inside the picture', () => {
    const cut = closeUps.filter((id) => {
      const spot = spotOf(id);
      if (!spot) return true;
      const { x, y, side } = frameOf(spot);
      return x < 0 || y < 0 || x + side > sheets.east.to || y + side > sheet.height;
    });
    expect(cut).toEqual([]);
  });
});
