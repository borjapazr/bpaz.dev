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

  it('shows from the lighthouse to the cathedral through the window of a phone', () => {
    const opening = { centre: 300, height: 220 };
    const { scale, x, y } = placeSheet(390, 660, views.overview, { opening, room: null });
    const lighthouse = { x: x + 837 * scale, y: y + 496 * scale };
    const cathedral = { x: x + 1400 * scale, y: y + 330 * scale };
    for (const place of [lighthouse, cathedral]) {
      expect(place.x).toBeGreaterThan(20);
      expect(place.x).toBeLessThan(370);
      expect(Math.abs(place.y - opening.centre)).toBeLessThan(opening.height / 2);
    }
  });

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
