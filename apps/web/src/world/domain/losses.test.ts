import { describe, expect, it } from 'vitest';

import { beginsLight, type Loss, wayBack } from './losses.ts';

const [second, hour] = [1000, 3_600_000];
const seen = (at: number): Loss => ({ at, wasSeen: true });
const behind = (at: number): Loss => ({ at, wasSeen: false });

describe('what happens when a phone takes the card of the map away (DEV-08)', () => {
  it('comes back asking for less', () => {
    expect(wayBack([], seen(0))).toBe('lighter');
    expect(wayBack([seen(0)], seen(2 * hour))).toBe('lighter');
  });

  it('does not insist when it goes again: the browser would close the page', () => {
    expect(wayBack([seen(0)], seen(20 * second))).toBe('when-asked');
    expect(wayBack([seen(0), seen(20 * second)], seen(40 * second))).toBe('when-asked');
  });

  it('comes back as it was if nobody was looking: another app needed the room', () => {
    expect(wayBack([], behind(0))).toBe('as-it-was');
    expect(wayBack([behind(0)], behind(20 * second))).toBe('as-it-was');
    expect(wayBack([behind(0)], seen(20 * second))).toBe('lighter');
  });

  it('remembers for a day that it did not fit', () => {
    expect(beginsLight([], 0)).toBe(false);
    expect(beginsLight([seen(0)], 5 * hour)).toBe(true);
    expect(beginsLight([behind(0)], 5 * hour)).toBe(false);
    expect(beginsLight([seen(0)], 25 * hour)).toBe(false);
  });
});
