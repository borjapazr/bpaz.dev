import type { Action } from '@bpaz/contracts';
import { expect, test } from 'vitest';

import { addressOfAction } from './address-of-action.ts';

const from = (action: Action) => addressOfAction(action, 'gl', '/gl/writing/x');

test('each action leads to the same address as its button (AST-04)', () => {
  expect(from({ type: 'open-page', page: 'home' })).toBe('/gl');
  expect(from({ type: 'open-page', page: 'about' })).toBe('/gl/quen-son');
  expect(from({ type: 'open-article', slug: 'x' })).toBe('/gl/escritos/x');
  expect(from({ type: 'go-to-place', place: 'vigo' })).toBe('/gl/mundo/vigo');
  expect(from({ type: 'start-tour', stops: ['frades', 'vigo'] })).toBe(
    '/gl/mundo/frades?tour=frades.vigo',
  );
  expect(from({ type: 'start-tour', stops: ['vigo'] })).toBe('/gl/mundo');
  expect(from({ type: 'start-tour', stops: [] })).toBe('/gl/mundo/frades?tour=guided');
});

test('the sky changes where the visitor is, or takes them to the map', () => {
  const rain: Action = { type: 'set-sky', moment: 'sunset', weather: 'rain' };
  expect(from(rain)).toBe('/gl/mundo?moment=sunset&weather=rain');
  expect(addressOfAction({ ...rain, moment: null }, 'es', '/es/mundo/vigo')).toBe(
    '/es/mundo/vigo?weather=rain',
  );
});

test('a festival is on the map, on its own day', () => {
  expect(from({ type: 'show-festival', festival: 'san-juan' })).toBe('/gl/mundo?festival=san-juan');
});

test('changing language stays on the same page', () => {
  expect(from({ type: 'set-language', language: 'en' })).toBe('/en/writing/x');
});

test('changing the theme goes nowhere', () => {
  expect(from({ type: 'set-theme', theme: 'dark' })).toBeNull();
});
