import type { Action, TourStep } from '@bpaz/contracts';
import { expect, test } from 'vitest';

import { addressOfAction } from './address-of-action.ts';

const from = (action: Action) => addressOfAction(action, 'gl', '/gl/writing/x');

test('each action leads to the same address as its button (AST-04)', () => {
  expect(from({ type: 'open-page', page: 'home' })).toBe('/gl');
  expect(from({ type: 'open-page', page: 'about' })).toBe('/gl/about');
  expect(from({ type: 'open-article', slug: 'x' })).toBe('/gl/writing/x');
  expect(from({ type: 'go-to-place', place: 'vigo' })).toBe('/gl/world/vigo');
  expect(from({ type: 'start-tour', stops: ['frades', 'vigo'] })).toBe(
    '/gl/world/frades?tour=frades.vigo',
  );
  expect(from({ type: 'start-tour', stops: ['vigo'] })).toBe('/gl/world');
  expect(from({ type: 'start-tour', stops: [] })).toBe('/gl/world/frades?tour=guided');
});

test('the sky changes where the visitor is, or takes them to the map', () => {
  const rain: Action = { type: 'set-sky', moment: 'sunset', weather: 'rain' };
  expect(from(rain)).toBe('/gl/world?moment=sunset&weather=rain');
  expect(addressOfAction({ ...rain, moment: null }, 'es', '/es/world/vigo')).toBe(
    '/es/world/vigo?weather=rain',
  );
});

test('a festival is on the map, on its own day', () => {
  expect(from({ type: 'show-festival', festival: 'san-juan' })).toBe('/gl/world?festival=san-juan');
});

test('changing language stays on the same page', () => {
  expect(from({ type: 'set-language', language: 'en' })).toBe('/en/writing/x');
});

test('changing the theme goes nowhere', () => {
  expect(from({ type: 'set-theme', theme: 'dark' })).toBeNull();
});

const follow = (step: TourStep, pathname: string, search: string) =>
  addressOfAction({ type: 'follow-tour', step }, 'es', pathname, search);

test('a tour goes on, goes back and is left from wherever it is', () => {
  expect(follow('next', '/es/world/frades', '?tour=guided')).toBe('/es/world/farm?tour=guided');
  expect(follow('back', '/es/world/farm', '?tour=guided')).toBe('/es/world/frades?tour=guided');
  expect(follow('back', '/es/world/frades', '?tour=guided')).toBeNull();
  expect(follow('next', '/es/world/coruna', '?tour=guided')).toBe('/es/world?tour=finished');
  expect(follow('next', '/es/world/vigo', '?tour=frades.vigo.santiago')).toBe(
    '/es/world/santiago?tour=frades.vigo.santiago',
  );
  expect(follow('leave', '/es/world/vigo', '?tour=frades.vigo.santiago')).toBe('/es/world/vigo');
  expect(follow('next', '/es/about', '')).toBeNull();
});

test('what is done to the map needs a map in front', () => {
  expect(from({ type: 'move-map', how: 'closer' })).toBe('/gl/world');
  expect(from({ type: 'celebrate' })).toBe('/gl/world');
  expect(addressOfAction({ type: 'celebrate' }, 'gl', '/gl/world/vigo')).toBeNull();
  expect(from({ type: 'show-secret', secret: 'whale' })).toBe('/gl/world?secret=whale');
  expect(from({ type: 'show-buoys' })).toBe('/gl/world?open=buoys');
});
