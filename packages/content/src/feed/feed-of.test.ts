import { locales } from '@bpaz/contracts';
import { describe, expect, it } from 'vitest';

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
    expect(content).not.toMatch(/href=&quot;[#/]/);
  });

  it('has nothing loose that breaks the XML', () => {
    const feed = feedOf('es', drafts);
    expect(feed).not.toMatch(/&(?!amp;|lt;|gt;|quot;)/);
    const [opened, closed] = [/<[a-z][^>]*[^/]>/g, /<\/[^>]+>/g].map((tag) => feed.match(tag));
    expect(opened).toHaveLength(closed?.length ?? 0);
  });

  it('keeps drafts for whoever is writing them', () => {
    expect(feedOf('es', { drafts: false })).not.toContain('<item>');
  });
});
