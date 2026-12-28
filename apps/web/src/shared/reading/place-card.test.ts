import { describe, expect, it } from 'vitest';

import { type Box, placeCard } from './place-card.ts';

const screen: Box = { left: 12, right: 988, top: 12, bottom: 700 };
const card = { width: 300, height: 80 };
const number = (left: number, top: number): Box => ({
  left,
  right: left + 20,
  top,
  bottom: top + 16,
});

describe('the card of a source (WEB-10)', () => {
  it('goes under its number, in the middle', () => {
    expect(placeCard(number(490, 200), card, screen)).toEqual({
      left: 350,
      top: 225,
      side: 'below',
      points: 150,
    });
  });

  it('is whole at both edges, and still points to its number', () => {
    const first = placeCard(number(20, 200), card, screen);
    const last = placeCard(number(960, 200), card, screen);
    expect(first).toMatchObject({ left: 12, points: 18 });
    expect(last).toMatchObject({ left: 688, points: 282 });
  });

  it('goes over it when there is no room below, and only if there is above', () => {
    expect(placeCard(number(490, 660), card, screen)).toMatchObject({ side: 'above', top: 571 });
    const short = { ...screen, bottom: 120 };
    expect(placeCard(number(490, 60), card, short).side).toBe('below');
  });

  it('never covers what it talks about', () => {
    for (let top = 12; top < 690; top += 13) {
      const about = number(300, top);
      const { top: from, side } = placeCard(about, card, screen);
      expect(side === 'below' ? from > about.bottom : from + card.height < about.top).toBe(true);
    }
  });
});
