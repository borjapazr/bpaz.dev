import { landmarkIds, placeIds } from '@bpaz/contracts';
import { describe, expect, it } from 'vitest';

import { lantern, sheet, sheets } from './sheet.ts';
import { closeUps, frameOf, spotOf } from './spots.ts';

describe('what a text can talk about', () => {
  it('has every place, building and buoy on the drawing', () => {
    const lost = [...placeIds, ...landmarkIds, 'buoy-lamp', 'buoy-cursor'].filter((id) => {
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

  it('puts the newest buoy next to the lighthouse', () => {
    const { x = 0, y = 0 } = spotOf('buoy-lamp')?.at ?? {};
    expect(Math.hypot(x - lantern.x, y - lantern.y)).toBeLessThan(140);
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
