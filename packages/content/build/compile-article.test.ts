import { describe, expect, it } from 'vitest';

import { compileArticle, withoutMarks } from './compile-article.ts';

const frontMatter = `---
title: A test article
summary: Long enough to be a real summary of something.
published: 2026-12-26
topic: ai
emblem: lamp
---
`;
const identity = { slug: 'a-test-article', locale: 'en' } as const;

describe('compiling an article', () => {
  it('turns Markdown into HTML with an index', async () => {
    const article = await compileArticle(
      `${frontMatter}\nHello.\n\n## One part\n\nText.`,
      identity,
    );
    expect(article.headings).toEqual([{ id: 'one-part', text: 'One part' }]);
    expect(article.html).toContain('<h2 id="one-part">One part</h2>');
    expect(article.draft).toBe(false);
  });

  it('keeps wide tables inside their own box', async () => {
    const article = await compileArticle(
      `${frontMatter}\n| A | B |\n|---|---|\n| 1 | 2 |`,
      identity,
    );
    expect(article.html).toMatch(/<div class="table" tabindex="0"><table>/);
  });

  it('stops when the front matter has an unknown field', async () => {
    const broken = frontMatter.replace('topic: ai', 'topic: ai\nauthor: someone');
    await expect(compileArticle(`${broken}\nHello.`, identity)).rejects.toThrow(/author/);
  });

  it('stops at an unknown block instead of publishing it as text', async () => {
    await expect(compileArticle(`${frontMatter}\n:::alarm\nHi\n:::`, identity)).rejects.toThrow(
      /alarm/,
    );
  });

  it('marks words with the light, a brush or a circle, also with something inside', async () => {
    const { html, text } = await compileArticle(
      `${frontMatter}\nIt was :light[a **switch**], :brush[really], of :circle[2.7].`,
      identity,
    );
    expect(html).toContain('<mark class="light">a <strong>switch</strong></mark>');
    expect(html).toContain('<em class="brush">really</em>');
    expect(html).toContain('<span class="circle">2.7</span>');
    expect(text).toBe('It was a switch, really, of 2.7.');
    await expect(compileArticle(`${frontMatter}\nIt was :lite[this].`, identity)).rejects.toThrow(
      /lite/,
    );
  });

  it('gives each number what its note says', async () => {
    const { html } = await compileArticle(
      `${frontMatter}\nIt is known.[^one]\n\n[^one]: Somebody, [A paper](https://example.com), 2026.`,
      identity,
    );
    expect(html).toContain('data-note="Somebody, A paper, 2026."');
  });

  it('serves the Markdown clean of marks', () => {
    expect(
      withoutMarks(
        ':::figures\n- **19** sketches\n:::\n\nIt was :light[a [link](/x) here] and :circle[4.2].',
      ),
    ).toBe('- **19** sketches\n\nIt was a [link](/x) here and 4.2.');
  });
});
