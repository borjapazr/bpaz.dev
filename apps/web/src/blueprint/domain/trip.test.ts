import { describe, expect, it } from 'vitest';

import { startTrip, viewOnTrip } from './trip.ts';
import { views, viewOfSpot } from './view.ts';

const arteixo = viewOfSpot({ at: { x: 985, y: 343 }, zoom: 1.75 }, views.land);
const plexus = viewOfSpot({ at: { x: 1760, y: 338 }, zoom: 2.2 }, views.land);
const nextDoor = viewOfSpot({ at: { x: 1010, y: 360 }, zoom: 1.75 }, views.land);

describe('trips over the drawing', () => {
  it('start where the visitor was and end where the text says', () => {
    const trip = startTrip(arteixo, plexus, 1000);
    expect(viewOnTrip(trip, plexus, 1000)).toEqual(arteixo);
    expect(viewOnTrip(trip, plexus, 1000 + trip.seconds * 1000)).toBeNull();
  });

  it('take longer the farther they go, and never too long', () => {
    const near = startTrip(arteixo, nextDoor, 0).seconds;
    const far = startTrip(arteixo, plexus, 0).seconds;
    expect(far).toBeGreaterThan(near);
    expect(far).toBeLessThanOrEqual(1.3);
  });

  it('step back on the way when it is far, and hardly when it is next door', () => {
    const middle = (to: typeof plexus) => {
      const trip = startTrip(arteixo, to, 0);
      return viewOnTrip(trip, to, trip.seconds * 500)?.zoom ?? 0;
    };
    expect(middle(plexus)).toBeLessThan(arteixo.zoom);
    expect(middle(nextDoor) / arteixo.zoom).toBeGreaterThan(0.98);
  });
});
