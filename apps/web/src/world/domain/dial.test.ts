import { placesOnMap } from '@bpaz/map-data';
import { describe, expect, it } from 'vitest';

import { distanceOf, headingOf, pointOnDial, pointOnMap, sightOnDial, zoomOf } from './dial.ts';

const quarter = Math.PI / 2;

describe('the compass with the map inside (NAV-07)', () => {
  it('says where the camera looks', () => {
    expect(headingOf(0)).toBe('north');
    expect(headingOf(-0.54)).toBe('northeast');
    expect(headingOf(quarter)).toBe('west');
    expect(headingOf(Math.PI)).toBe('south');
    expect(headingOf(-9 * quarter)).toBe('east');
  });

  it.each([0, 0.7, -2, Math.PI])('finds on the map what is pressed, turned %d', (azimuth) => {
    const { x, z } = placesOnMap.vigo.wide;
    const north = pointOnDial({ x, z });
    const [cos, sin] = [Math.cos(azimuth), Math.sin(azimuth)];
    const seen = { x: north.x * cos - north.y * sin, y: north.x * sin + north.y * cos };
    const found = pointOnMap(seen, azimuth);
    expect(found.x).toBeCloseTo(x, 6);
    expect(found.z).toBeCloseTo(z, 6);
  });

  it('keeps every place inside the circle', () => {
    for (const { wide } of Object.values(placesOnMap)) {
      const { x, y } = pointOnDial(wide);
      expect(Math.hypot(x, y)).toBeLessThan(46);
    }
  });

  it('draws what is seen in front of the camera, and never as a dot', () => {
    const close = sightOnDial({ ...placesOnMap.borja.wide, distance: 5 });
    const far = sightOnDial({ ...placesOnMap.borja.wide, distance: 400 });
    expect(close.length).toBe(7);
    expect(far.length).toBe(30);
  });
});

describe('the zoom', () => {
  it('goes and comes back', () => {
    for (const distance of [5, 20, 206, 420]) {
      expect(distanceOf(zoomOf(distance))).toBeCloseTo(distance, 6);
    }
  });

  it('is up when close and down when far, and does not leave its track', () => {
    expect(zoomOf(5)).toBe(1);
    expect(zoomOf(420)).toBe(0);
    expect(zoomOf(900)).toBe(0);
    expect(distanceOf(3)).toBe(5);
  });
});
