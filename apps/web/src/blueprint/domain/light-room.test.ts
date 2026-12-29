import { describe, expect, it } from 'vitest';

import { insideRoom, roomForLight } from './light-room.ts';
import { mixViews, views } from './view.ts';

const computer = {
  width: 1440,
  height: 900,
  paperEnds: 0,
  listEnds: 0,
  covered: 0,
  margin: 72,
  proportion: 1,
  opening: null,
  countryStarts: 0,
};
const phone = {
  width: 390,
  height: 760,
  paperEnds: 0,
  listEnds: 0,
  covered: 0,
  margin: 20,
  proportion: 1,
  opening: { centre: 380, height: 280 },
  countryStarts: 0,
};

describe('the light is never under a text (WEB-04)', () => {
  it('keeps to the side that the section leaves', () => {
    expect(roomForLight(views.overview, computer)?.left).toBeGreaterThan(600);
    expect(roomForLight(views.hillfort, computer)?.right).toBeLessThan(800);
  });

  it('goes after the text on a big screen, where the page stays in the middle', () => {
    const huge = { ...computer, width: 3440, height: 1440, margin: 728, proportion: 1.48 };
    expect(roomForLight(views.overview, huge)?.left).toBeGreaterThan(728 + 560 * 1.48);
    expect(roomForLight(views.hillfort, huge)?.right).toBeLessThan(3440 - 728 - 560 * 1.48);
  });

  it('goes out while a section leaves by one side and the next one comes by the other', () => {
    expect(roomForLight(mixViews(views.sea, views.hillfort, 0.5), computer)).toBeNull();
  });

  it('keeps to the window on a phone, and out of it there is none', () => {
    expect(roomForLight(views.overview, phone)).toMatchObject({ top: 240, bottom: 520 });
    expect(roomForLight(views.sea, phone)).toMatchObject({ top: 240, bottom: 520 });
    expect(roomForLight(views.overview, { ...phone, opening: null })).toBeNull();
  });

  it('stays with the country when the page has scrolled past the top of the sheet (WEB-04)', () => {
    const scrolled = { ...phone, opening: { centre: 60, height: 260 } };
    expect(roomForLight(views.overview, { ...scrolled, countryStarts: 100 })).toMatchObject({
      top: 100,
      bottom: 190,
    });
    // And if all that is left of the window is sky, it does not go out by the other side
    expect(roomForLight(views.overview, { ...scrolled, countryStarts: 400 })).toMatchObject({
      top: 190,
      bottom: 190,
    });
  });

  it('starts after the paper of a page', () => {
    expect(roomForLight(views.land, { ...computer, paperEnds: 900 })?.left).toBe(900);
  });

  it('starts under the list of what a page has', () => {
    const beside = { ...computer, paperEnds: 760, listEnds: 340 };
    expect(roomForLight(views.land, beside)).toMatchObject({ left: 760, top: 340 });
  });

  it('goes out beside something that leaves it no room for a whole circle', () => {
    expect(roomForLight(views.overview, { ...computer, covered: 1226 })).toBeNull();
    expect(roomForLight(views.overview, { ...computer, width: 1920, covered: 1300 })?.left).toBe(
      1300,
    );
  });

  it('stops at the border when the cursor goes over the text', () => {
    const room = { left: 660, right: 1440, top: 50, bottom: 800 };
    const { x, y } = insideRoom({ x: 200, y: 400 }, room, 190);
    expect(x - 190).toBeGreaterThan(660);
    expect(y).toBe(400);
  });
});
