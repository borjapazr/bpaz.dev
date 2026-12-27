import { describe, expect, it } from 'vitest';

import { placeSheet, viewAt, views } from './view.ts';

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
});
