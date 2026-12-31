import { existsSync, readFileSync } from 'node:fs';

import { expect, test } from 'vitest';

import { drawnTitles, sharedTitles } from './shared-titles.ts';

test('the picture of a shared link says the title that its page has now: `pnpm banner` (WEB-14)', () => {
  expect(JSON.parse(readFileSync(drawnTitles, 'utf8'))).toEqual(sharedTitles());
});

test.each(Object.keys(sharedTitles()))('%s has its picture (WEB-14)', (name) => {
  const picture = new URL(`../../apps/web/public/share/${name}.jpg`, import.meta.url);
  expect(existsSync(picture)).toBe(true);
});
