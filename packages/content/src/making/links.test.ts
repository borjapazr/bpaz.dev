import { locales } from '@bpaz/contracts';
import { describe, expect, it } from 'vitest';

import { makingIds, makingTexts, withDocumentation } from './index.ts';

const linksIn = (text: string, locale: 'es' | 'gl' | 'en') =>
  withDocumentation(text, locale).flatMap(({ text: name, href }) => (href ? [[name, href]] : []));

describe('what the site is made with leads to its documentation (WEB-01)', () => {
  it('says the same text, in pieces', () => {
    for (const locale of locales) {
      for (const id of makingIds) {
        const { text } = makingTexts[locale].sections[id];
        const pieces = withDocumentation(text, locale).map((piece) => piece.text);
        expect(pieces.join('')).toBe(text);
      }
    }
  });

  it('finds the five protocols, and does not take WebMCP for MCP', () => {
    for (const locale of locales) {
      const names = linksIn(makingTexts[locale].sections.agents.text, locale).map(([name]) => name);
      expect(names).toEqual(['MCP', 'A2A', 'AG-UI', 'WebMCP', 'A2UI', 'Markdown']);
    }
  });

  it('is in Spanish for who reads in Spanish or Galician, where there is one', () => {
    expect(linksIn('Python', 'gl')).toEqual([['Python', 'https://docs.python.org/es/3/']]);
    expect(linksIn('Python', 'en')).toEqual([['Python', 'https://docs.python.org/3/']]);
  });
});
