import { siteTexts } from '@bpaz/content';
import { defaultLocale, type Locale, locales } from '@bpaz/contracts';

import { sharedPicture } from './shared-picture.ts';

const origin = 'https://bpaz.dev';

/** As Open Graph wants them: with a country, that for these three is where Borja speaks them. */
const regions: Readonly<Record<Locale, string>> = { es: 'es_ES', gl: 'gl_ES', en: 'en_GB' };

interface PageHead {
  readonly locale: Locale;
  /** Internal path without the language: `/writing/x`. */
  readonly path: string;
  readonly title?: string;
  readonly description?: string;
  /** Its picture for a shared link, in `public/share`. Without one, it is the one of the site. */
  readonly picture?: string;
  /** Only for an article: the day when it came out. */
  readonly published?: string;
  /** What the page is about, for search engines: https://schema.org. */
  readonly data?: object;
}

function addressOf(locale: Locale, path: string): string {
  return `${origin}/${locale}${path}`;
}

/** How many letters of a title a search engine shows. It cuts what goes after them. */
const shown = 60;

/** A title with his name at the end: once, and only where both are seen whole. */
export function signed(title: string): string {
  const both = `${title} · Borja Paz`;
  return title.includes('Borja Paz') || both.length > shown ? title : both;
}

/** Title, description, picture and the address of the same page in the other languages. */
export function pageHead({ locale, path, title, description, picture, published, data }: PageHead) {
  const { meta, writing } = siteTexts[locale];
  const fullTitle = signed(title ?? meta.title);
  const summary = description ?? meta.description;
  const image = sharedPicture(picture && `share/${picture}-${locale}`);
  return {
    meta: [
      { title: fullTitle },
      { name: 'description', content: summary },
      // They may show the picture as big as they want, and as much of the text as they need
      { name: 'robots', content: 'index, follow, max-image-preview:large, max-snippet:-1' },
      { name: 'author', content: 'Borja Paz Rodríguez' },
      { property: 'og:site_name', content: 'Borja Paz' },
      { property: 'og:title', content: fullTitle },
      { property: 'og:description', content: summary },
      { property: 'og:type', content: published === undefined ? 'website' : 'article' },
      { property: 'og:url', content: addressOf(locale, path) },
      { property: 'og:locale', content: regions[locale] },
      ...locales
        .filter((other) => other !== locale)
        .map((other) => ({ property: 'og:locale:alternate', content: regions[other] })),
      { property: 'og:image', content: image },
      { property: 'og:image:width', content: '1200' },
      { property: 'og:image:height', content: '630' },
      { property: 'og:image:alt', content: meta.share },
      ...(published === undefined
        ? []
        : [
            { property: 'article:published_time', content: published },
            { property: 'article:author', content: addressOf(locale, '/about') },
          ]),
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
