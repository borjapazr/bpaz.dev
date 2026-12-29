import { locales } from '@bpaz/contracts';
import { describe, expect, it } from 'vitest';

import { answerFromSearch, libraryFor, markdownOf, readConnectPage, siteTexts } from '../index.ts';

describe('how to connect', () => {
  it('has the same parts in the three languages', async () => {
    const [first, ...others] = await Promise.all(locales.map(readConnectPage));
    for (const other of others) {
      expect(other.headings).toHaveLength(first?.headings.length ?? 0);
      expect(other.html.match(/data-copy/g)).toHaveLength(
        first?.html.match(/data-copy/g)?.length ?? 0,
      );
    }
  });

  it.each(locales)('leads only to parts that are there: %s', async (locale) => {
    const { html, headings } = await readConnectPage(locale);
    const ids = headings.map(({ id }) => id);
    const ways = [...html.matchAll(/href="#([^"]+)"/g)].map(([, id = '']) => decodeURI(id));
    expect(ways.length).toBeGreaterThan(5);
    expect(ids).toEqual(expect.arrayContaining(ways));
  });

  it.each([
    ['es', '¿Cómo conecto mi asistente?'],
    ['gl', 'Que é WebMCP?'],
    ['en', 'How do I connect my assistant?'],
  ] as const)('is found by whoever asks for it: %s', (locale, question) => {
    const { citations } = answerFromSearch(
      question,
      libraryFor(locale, { drafts: false }),
      siteTexts[locale].jen,
    );
    expect(citations.map(({ href }) => href)).toContain(`/${locale}/connect`);
  });

  it('is served as Markdown with its commands and with no marks', () => {
    const text = markdownOf('/en/connect', { drafts: false });
    expect(text).toContain('claude mcp add --transport http bpaz https://bpaz.dev/api/mcp');
    expect(text).not.toMatch(/:light|^:::/m);
  });
});
