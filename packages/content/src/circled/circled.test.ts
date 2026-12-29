import { type Locale, locales } from '@bpaz/contracts';
import { describe, expect, it } from 'vitest';

import { makingTexts } from '../making/index.ts';
import { privacyTexts } from '../privacy/index.ts';
import { siteTexts } from '../site/index.ts';
import { circled, type CircledPage } from './circled.ts';

/** The texts that each page puts through `Circled`. */
const written: Readonly<Record<CircledPage, (locale: Locale) => readonly string[]>> = {
  home: (locale) => [siteTexts[locale].home.lead, ...siteTexts[locale].home.askJenText],
  about: (locale) => {
    const { stages, projects } = siteTexts[locale].about;
    return [...stages, ...projects].map(({ text }) => text);
  },
  making: (locale) => Object.values(makingTexts[locale].sections).flatMap(({ text }) => text),
  privacy: (locale) => [
    privacyTexts[locale].lead,
    ...Object.values(privacyTexts[locale].sections).flatMap(({ text }) => text),
  ],
};
const pages = ['home', 'about', 'making', 'privacy'] as const satisfies readonly CircledPage[];

describe('what has a circle round it', () => {
  it.each(locales.flatMap((locale) => pages.map((page) => ({ locale, page }))))(
    'is written once, and each one in its own part: $page in $locale',
    ({ locale, page }) => {
      const texts = written[page](locale);
      const parts = circled[locale][page].map((words) =>
        texts.flatMap((text, index) => (text.includes(words) ? [index] : [])),
      );
      expect(parts.map(({ length }) => length)).toEqual(parts.map(() => 1));
      expect(new Set(parts.flat()).size).toBe(parts.length);
    },
  );
});
