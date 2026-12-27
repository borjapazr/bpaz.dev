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
});

test('changing language stays on the same page', () => {
  expect(from({ type: 'set-language', language: 'en' })).toBe('/en/writing/x');
});

test('changing the theme goes nowhere', () => {
  expect(from({ type: 'set-theme', theme: 'dark' })).toBeNull();
});
