import { locales } from '@bpaz/contracts';
import { describe, expect, it } from 'vitest';

import { listArticles } from '../articles/library.ts';
import { feedOf } from './feed-of.ts';

const drafts = { drafts: true };

describe('the feed (WEB-15)', () => {
  it.each(locales)('in %s has its own language and its own address', (locale) => {
    const feed = feedOf(locale, drafts);
    expect(feed).toContain(`<language>${locale}</language>`);
    expect(feed).toContain(`href="https://bpaz.dev/${locale}/feed.xml" rel="self"`);
  });

  it('brings each article complete, with addresses that work anywhere', () => {
    const [, content = ''] = /<content:encoded>([^<]*)</.exec(feedOf('es', drafts)) ?? [];
    expect(content.length).toBeGreaterThan(1000);
    expect(content).not.toMatch(/(?:href|src)=&quot;[#/]/);
  });

  it('has nothing loose that breaks the XML', () => {
    const feed = feedOf('es', drafts);
    expect(feed).not.toMatch(/&(?!amp;|lt;|gt;|quot;)/);
    const [opened, closed] = [/<[a-z][^>]*[^/]>/g, /<\/[^>]+>/g].map((tag) => feed.match(tag));
    expect(opened).toHaveLength(closed?.length ?? 0);
  });

  it('has every article that is published', () => {
    const published = { drafts: false };
    const items = feedOf('gl', published).match(/<item>/g) ?? [];
    expect(items).toHaveLength(listArticles('gl', published).length);
  });
});
