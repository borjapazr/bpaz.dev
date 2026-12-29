import { describe, expect, it } from 'vitest';

import {
  anchorAt,
  gapInSight,
  gapsInSight,
  placeSheet,
  viewAt,
  viewOfSpot,
  views,
} from './view.ts';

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

  it('puts what each section talks about in its gap, on a phone', () => {
    const opening = { centre: 300, height: 220 };
    const { scale, x, y } = placeSheet(390, 660, views.sea, { opening, room: null });
    expect(x + views.sea.focus.x * scale).toBeCloseTo(195);
    expect(y + views.sea.focus.y * scale).toBeCloseTo(opening.centre);
  });
});

describe('the gaps of a page on a phone (WEB-04)', () => {
  const gaps = [
    { centre: 400, height: 200 },
    { centre: 1500, height: 240 },
  ];

  it('the one in front of who reads is the one with the light', () => {
    expect(gapInSight(gaps, 0, 800)?.centre).toBe(400);
    expect(gapInSight(gaps, 1100, 800)?.centre).toBe(400);
    expect(gapInSight(gaps, 1100, 800)?.height).toBe(240);
  });

  it('are all open while something of them is on the screen, or the light would go out of one at once', () => {
    const near = [...gaps, { centre: 1050, height: 200 }];
    expect(gapsInSight(near, 800, 700).map(({ centre }) => centre)).toEqual([250, 700]);
    // Only its lower edge is left
    expect(gapsInSight(near, 460, 480).map(({ centre }) => centre)).toEqual([-60]);
    expect(gapInSight(near, 460, 480)).toBeNull();
    expect(gapsInSight(near, 520, 420)).toEqual([]);
  });

  it('and what a section talks about is in its gap, and walks to the next one with no jumps', () => {
    const stops = gaps.map(({ centre }) => ({ view: 'sea' as const, centre }));
    expect(anchorAt(stops, 100)).toBe(400);
    expect(anchorAt(stops, 400)).toBe(400);
    expect(anchorAt(stops, 1500)).toBe(1500);
    expect(anchorAt(stops, 2000)).toBe(1500);
    const way = Array.from({ length: 111 }, (_, step) => anchorAt(stops, 400 + step * 10));
    const steps = way.slice(1).map((place, index) => place - (way[index] ?? 0));
    expect(Math.min(...steps)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...steps)).toBeLessThan(20);
  });

  it('and between one and the next there is none', () => {
    expect(gapInSight(gaps, 500, 700)).toBeNull();
  });
});
