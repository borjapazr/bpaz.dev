import { overview, placesOnMap, secretViews, visitViews } from '@bpaz/map-data';
import { describe, expect, it } from 'vitest';

import { festivalOf, isBorja, viewFor, whoComes } from './goal.ts';

const laptop = { isTall: false, aspect: 1.4 };
const phone = { isTall: true, aspect: 0.5 };

describe('what somebody comes to see (NAV-08)', () => {
  it('is the whole country when they do not say anything, and when they type the old code', () => {
    expect(viewFor(undefined, laptop)).toEqual(overview.wide);
    expect(viewFor(undefined, phone)).toEqual(overview.tall);
    expect(viewFor({ secret: 'konami' }, laptop)).toEqual(overview.wide);
  });

  it('has its own view, another one on a phone and another one in the guided visit', () => {
    expect(viewFor({ place: 'vigo' }, laptop)).toEqual(placesOnMap.vigo.wide);
    expect(viewFor({ place: 'vigo' }, phone)).toEqual(placesOnMap.vigo.tall);
    expect(viewFor({ secret: 'octopus' }, phone)).toEqual(secretViews.octopus.tall);
    const square = viewFor({ place: 'frades', isGuided: true }, laptop);
    expect(square).toEqual((visitViews.frades ?? placesOnMap.frades).wide);
  });

  it('is seen from farther when the card leaves little room, but never from where it is a dot', () => {
    const narrow = { isTall: false, aspect: 0.7 };
    expect(viewFor(undefined, narrow).distance).toBeGreaterThan(overview.wide.distance);
    const borja = viewFor({ place: 'borja' }, narrow);
    expect(borja.distance).toBeGreaterThan(placesOnMap.borja.wide.distance);
    expect(borja.distance).toBeLessThanOrEqual(placesOnMap.borja.farthest ?? Infinity);
  });

  it('says who has to be there and what day it is', () => {
    expect(whoComes({ secret: 'whale' })).toBe('whale');
    expect(whoComes({ place: 'brother' })).toBe('mauro');
    expect(whoComes({ place: 'vigo' })).toBeNull();
    expect(isBorja({ place: 'borja' })).toBe(true);
    expect(isBorja(undefined)).toBe(false);
    expect(festivalOf({ festival: 'samain' })).toBe('samain');
    expect(festivalOf({ place: 'borja' })).toBeNull();
  });
});
