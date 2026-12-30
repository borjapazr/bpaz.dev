import { siteTexts } from '@bpaz/content';
import { locales, pageSchema } from '@bpaz/contracts';
import { describe, expect, it } from 'vitest';

import { offered, suggest as suggestAll } from './suggestions.ts';

const { jen } = siteTexts.es;
const suggest = (...all: Parameters<typeof suggestAll>) =>
  suggestAll(...all).map(({ question }) => question);
const day = { isNight: false, isWet: false };
const nothing = { asked: [], sky: null };

describe('what Jen offers (AST-23)', () => {
  it('is always four different things, in every page and language', () => {
    for (const locale of locales) {
      for (const page of pageSchema.options) {
        for (let turn = 0; turn < 12; turn++) {
          const sky = page === 'world' ? day : null;
          const all = suggest(siteTexts[locale].jen, page, { turn, asked: [], sky });
          expect(new Set(all).size).toBe(offered);
        }
      }
    }
  });

  it('is something else for who begins again', () => {
    const [one, other] = [0, 1].map((turn) => suggest(jen, 'home', { ...nothing, turn }));
    expect(other?.some((question) => one?.includes(question))).toBe(false);
  });

  it('is not what has already been asked, while there is something else', () => {
    const asked = jen.suggestions.world.slice(0, 2).map(({ question }) => question);
    for (let turn = 0; turn < 20; turn++) {
      const all = suggest(jen, 'world', { turn, asked, sky: day });
      expect(all.some((question) => asked.includes(question))).toBe(false);
    }
    // With everything asked there is still something to press
    const again = suggest(jen, 'home', {
      turn: 0,
      asked: jen.suggestions.home.map(({ question }) => question),
      sky: null,
    });
    expect(again).toHaveLength(offered);
  });

  it('is never the night in the middle of the night, nor more rain when it rains', () => {
    const { night, day: byDay, rain, clear } = jen.skySuggestions;
    for (let turn = 0; turn < 12; turn++) {
      const atNight = suggest(jen, 'world', {
        turn,
        asked: [],
        sky: { isNight: true, isWet: false },
      });
      const wetDay = suggest(jen, 'world', {
        turn,
        asked: [],
        sky: { isNight: false, isWet: true },
      });
      expect(atNight).not.toContain(night);
      expect(wetDay).not.toContain(rain);
      expect([byDay, rain]).toContain(atNight.at(-1));
      expect([night, clear]).toContain(wetDay.at(-1));
    }
  });
});
