import { expect, it } from 'vitest';

import { topicsOf } from './topics.ts';

it('offers only the topics that somebody wrote about, once and in order (WEB-09)', () => {
  const articles = [{ topic: 'web' }, { topic: 'ai' }, { topic: 'web' }] as const;
  expect(topicsOf(articles)).toEqual(['ai', 'web']);
  expect(topicsOf([])).toEqual([]);
});
