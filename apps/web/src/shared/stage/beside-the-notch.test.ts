import { describe, expect, it } from 'vitest';

import { isBesideTheNotch } from './beside-the-notch.ts';

const chrome = (version: number) =>
  `Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/${version}.0.8195.43 Mobile/15E148 Safari/604.1`;
const safari =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1';
/** An iPhone 14 Pro: 59 of notch, and 68 of buttons of Chrome. */
const long = 852;

describe('a page that Chrome puts beside the notch (DEV-06)', () => {
  it('is known by what it lacks', () => {
    expect(isBesideTheNotch({ agent: chrome(160), long, page: long - 59 - 68 })).toBe(true);
    // Without buttons at its side, and on a phone with the smallest notch
    expect(isBesideTheNotch({ agent: chrome(160), long: 812, page: 812 - 2 * 44 })).toBe(true);
  });

  it('is not one that only makes room for its buttons, nor one that is whole', () => {
    expect(isBesideTheNotch({ agent: chrome(160), long, page: long - 68 })).toBe(false);
    expect(isBesideTheNotch({ agent: chrome(160), long, page: long })).toBe(false);
  });

  it('is of the versions with the fault, and of no other browser', () => {
    const page = long - 59 - 68;
    expect(isBesideTheNotch({ agent: chrome(152), long, page })).toBe(false);
    expect(isBesideTheNotch({ agent: chrome(162), long, page })).toBe(false);
    // Safari with the page made bigger lays it narrower, and it goes under the notch
    expect(isBesideTheNotch({ agent: safari, long, page })).toBe(false);
  });
});
