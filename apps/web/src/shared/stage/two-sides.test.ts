import { describe, expect, it } from 'vitest';

import {
  type Here,
  otherSideOf,
  type Section,
  sectionFrom,
  sectionOf,
  type There,
} from './two-sides.ts';

const sections = ['home', 'writing', 'about'] as const satisfies readonly Section[];
/** What the address says, once they are there. */
const arrive = (there: There): Here =>
  there.side === 'world'
    ? { page: 'world', place: there.place, article: there.article, open: there.open }
    : { page: there.page, article: there.article };

describe('the two sides of the site', () => {
  it('have the same sections, and none of them changes side', () => {
    for (const from of [{ page: 'home' }, { page: 'making' }, { page: 'world' }] as const) {
      for (const section of sections) {
        const there = sectionFrom(from, section);
        expect(there.side).toBe(from.page === 'world' ? 'world' : 'website');
        expect(sectionOf(arrive(there))).toBe(section);
      }
    }
  });

  it('keep what one was looking at when they change side, there and back', () => {
    for (const page of sections) {
      const inside = arrive(otherSideOf({ page }));
      expect(inside.page).toBe('world');
      expect(sectionOf(inside)).toBe(page);
      expect(arrive(otherSideOf(inside, { page })).page).toBe(page);
    }
    const reading: Here = { page: 'writing', article: 'one-of-them' };
    expect(otherSideOf(reading)).toEqual({ side: 'world', article: 'one-of-them' });
    expect(arrive(otherSideOf(arrive(otherSideOf(reading)), reading))).toEqual(reading);
  });

  it('go back to where they were from what has no page of its own (NAV-15)', () => {
    const town: Here = { page: 'world', place: 'vigo' };
    expect(sectionOf(town)).toBeNull();
    expect(otherSideOf(town)).toEqual({ side: 'website', page: 'home' });
    expect(otherSideOf(town, { page: 'about' })).toEqual({ side: 'website', page: 'about' });
    expect(otherSideOf({ page: 'world' }, { page: 'making' })).toEqual({
      side: 'website',
      page: 'making',
    });
    expect(otherSideOf({ page: 'world', open: 'something else' }, { page: 'writing' }).side).toBe(
      'website',
    );
  });
});
