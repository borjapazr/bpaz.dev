import type { Action } from '@bpaz/contracts';
import { describe, expect, it } from 'vitest';

import { isDoneByHerself } from './by-herself.ts';

const vigo: Action = { type: 'go-to-place', place: 'vigo' };
const rain: Action = { type: 'set-sky', moment: null, weather: 'rain' };
const dark: Action = { type: 'set-theme', theme: 'dark' };
const writing: Action = { type: 'open-page', page: 'writing' };

describe('what Jen does by herself', () => {
  it.each<Action>([
    vigo,
    rain,
    writing,
    { type: 'start-tour', stops: [] },
    { type: 'show-secret', secret: 'whale' },
    { type: 'move-map', how: 'closer' },
    { type: 'celebrate' },
  ])('takes nobody who is reading anywhere: $type', (action) => {
    for (const isOrder of [true, false]) {
      expect(isDoneByHerself(action, { pathname: '/es/about', isOrder })).toBe(false);
    }
  });

  it('changes the light or the language wherever they are', () => {
    expect(isDoneByHerself(dark, { pathname: '/es', isOrder: false })).toBe(true);
    expect(
      isDoneByHerself({ type: 'set-language', language: 'gl' }, { pathname: '/es', isOrder: true }),
    ).toBe(true);
  });

  it('on the map, goes where it is told to and nowhere else', () => {
    expect(isDoneByHerself(vigo, { pathname: '/es/world', isOrder: true })).toBe(true);
    expect(isDoneByHerself(vigo, { pathname: '/es/world', isOrder: false })).toBe(false);
    expect(isDoneByHerself(rain, { pathname: '/es/world/vigo', isOrder: false })).toBe(true);
    expect(isDoneByHerself(writing, { pathname: '/es/world', isOrder: true })).toBe(false);
  });
});
