import { expect, test } from 'vitest';

import { readTour, tourOf, writeTour } from './tour.ts';

test('a tour goes to the address and comes back', () => {
  const stops = ['frades', 'vigo', 'mr-mars'] as const;
  expect(readTour(writeTour(stops))).toEqual(stops);
});

test('what is not on the map is left out, and with one stop there is no tour', () => {
  expect(readTour('frades.atlantis.vigo.vigo')).toEqual(['frades', 'vigo']);
  expect(readTour('frades.atlantis')).toBeNull();
  expect(readTour(undefined)).toBeNull();
});

test('a tour is never too long', () => {
  const many = ['borja', 'lighthouse', 'harbour', 'frades', 'horreo', 'cornfield'] as const;
  expect(tourOf([...many, 'stones', 'fiesta', 'ordes', 'vigo'])).toHaveLength(8);
});
