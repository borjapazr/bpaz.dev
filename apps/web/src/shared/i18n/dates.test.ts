import { expect, it } from 'vitest';

import { longDate, monthAndYear } from './dates.ts';

it.each([
  ['es', '27 de diciembre de 2026', 'dic 2026'],
  ['gl', '27 de decembro de 2026', 'dec 2026'],
  ['en', '27 December 2026', 'Dec 2026'],
] as const)('says a date in %s, also in a browser that does not know it', (locale, long, short) => {
  expect(longDate('2026-12-27', locale)).toBe(long);
  expect(monthAndYear('2026-12-27', locale)).toBe(short);
});
