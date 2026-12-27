import { siteTexts } from '@bpaz/content';
import { defaultLocale, type Locale, locales, toPublicPath } from '@bpaz/contracts';

const origin = 'https://bpaz.dev';

interface PageHead {
  readonly locale: Locale;
  /** Internal path without the language: `/writing/x`. */
  readonly path: string;
  readonly title?: string;
  readonly description?: string;
  readonly type?: 'website' | 'article';
  /** What the page is about, for search engines: https://schema.org. */
  readonly data?: object;
}

function addressOf(locale: Locale, path: string): string {
  return `${origin}${toPublicPath(`/${locale}${path}`)}`;
}

/** Title, description and the address of the same page in the other languages. */
export function pageHead({ locale, path, title, description, type = 'website', data }: PageHead) {
  const { meta, writing } = siteTexts[locale];
  const fullTitle = title === undefined ? meta.title : `${title} · Borja Paz`;
  const summary = description ?? meta.description;
  return {
    meta: [
      { title: fullTitle },
      { name: 'description', content: summary },
      { property: 'og:title', content: fullTitle },
      { property: 'og:description', content: summary },
      { property: 'og:type', content: type },
      { property: 'og:url', content: addressOf(locale, path) },
      { property: 'og:locale', content: locale },
    ],
    links: [
      { rel: 'canonical', href: addressOf(locale, path) },
      ...locales.map((other) => ({
        rel: 'alternate',
        hrefLang: other,
        href: addressOf(other, path),
      })),
      { rel: 'alternate', hrefLang: 'x-default', href: addressOf(defaultLocale, path) },
      {
        rel: 'alternate',
        type: 'application/rss+xml',
        title: `Borja Paz · ${writing.title}`,
        href: `/${locale}/feed.xml`,
      },
    ],
    scripts: data ? [{ type: 'application/ld+json', children: JSON.stringify(data) }] : [],
  };
}
