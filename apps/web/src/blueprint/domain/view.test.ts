import { describe, expect, it } from 'vitest';

import { placeSheet, viewAt, viewOfSpot, views } from './view.ts';

const milestones = [
  { view: 'overview', centre: 400 },
  { view: 'sea', centre: 1200 },
  { view: 'arteixo', centre: 2000 },
] as const;

describe('the view while scrolling', () => {
  it('is the one of the section in the middle of the screen', () => {
    expect(viewAt(milestones, 1200)).toEqual(views.sea);
  });

  it('stays between both sections on the way', () => {
    const { zoom } = viewAt(milestones, 800);
    expect(zoom).toBeGreaterThan(views.overview.zoom);
    expect(zoom).toBeLessThan(views.sea.zoom);
  });

  it('does not move before the first section or after the last one', () => {
    expect(viewAt(milestones, 0)).toEqual(views.overview);
    expect(viewAt(milestones, 9000)).toEqual(views.arteixo);
  });
});

describe('placing the sheet', () => {
  it('leaves the drawing on the side without text', () => {
    const { scale, x } = placeSheet(1440, 900, views.overview);
    expect(x + views.overview.focus.x * scale).toBeCloseTo(1440 * 0.64);
  });

  it.each([
    ['a short', 390, 660, { centre: 300, height: 220 }],
    ['a long', 412, 880, { centre: 430, height: 430 }],
  ] as const)(
    'shows from the lighthouse to the cathedral through the window of %s phone (WEB-19)',
    (_name, width, height, opening) => {
      const free = { opening, room: null };
      const { scale, x, y } = placeSheet(width, height, views.overview, free);
      const places = [
        { x: 837, y: 496 },
        { x: 1400, y: 330 },
      ].map((place) => ({ x: x + place.x * scale, y: y + place.y * scale }));
      const seen = places.filter(
        (place) =>
          place.x > 20 &&
          place.x < width - 20 &&
          Math.abs(place.y - opening.centre) < opening.height / 2,
      );
      expect(seen).toHaveLength(2);
      // And the sheet covers all of it
      expect(y).toBeLessThan(opening.centre - opening.height / 2);
    },
  );

  it('puts what is read in the middle of the free side (WEB-08)', () => {
    const view = viewOfSpot({ at: { x: 1760, y: 338 }, zoom: 2.2 }, views.land);
    const room = { x: 1090, y: 410 };
    const { scale, x, y } = placeSheet(1440, 900, view, { opening: null, room });
    expect(x + 1760 * scale).toBeCloseTo(room.x);
    expect(y + 338 * scale).toBeCloseTo(room.y);
  });

  it('shows what is pointed at on the side without text, also with no free side (WEB-07)', () => {
    const view = viewOfSpot({ at: { x: 2628, y: 164 }, zoom: 2.2 }, views.hillfort);
    const { scale, x } = placeSheet(1440, 900, view);
    expect(x + 2628 * scale).toBeCloseTo(1440 * 0.36);
  });

  it('forgets the window in the rest of the sections', () => {
    const opening = { centre: 300, height: 220 };
    expect(placeSheet(390, 660, views.sea, { opening, room: null })).toEqual(
      placeSheet(390, 660, views.sea),
    );
  });
});
