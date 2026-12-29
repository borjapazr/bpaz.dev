import { describe, expect, it } from 'vitest';

import { createCamera } from './camera.ts';
import { viewAt } from './domain/view.ts';

const page = viewAt([{ view: 'overview', centre: 400 }], 400);
const sea = viewAt([{ view: 'sea', centre: 400 }], 400);

describe('the camera of the drawing', () => {
  it('goes after the page, and arrives', () => {
    const camera = createCamera(false);
    camera.look(0, 0, page, null);
    let view = camera.look(16, 0.016, sea, null);
    expect(view.focus.x).not.toBe(sea.focus.x);
    for (let frame = 2; frame < 400; frame++) view = camera.look(frame * 16, 0.016, sea, null);
    expect(view).toBe(sea);
  });

  it('is somewhere even if the clock goes back (after zooming, the drawing was lost for good)', () => {
    const camera = createCamera(false);
    camera.look(0, 0, page, null);
    const view = camera.look(16, -0.004, sea, null);
    expect(Object.values(view.focus).every(Number.isFinite)).toBe(true);
    expect(Number.isFinite(view.zoom)).toBe(true);
  });
});
