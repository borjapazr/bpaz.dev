import { listArticles } from '@bpaz/content';
import { defaultLocale, type Locale, locales, placeIds } from '@bpaz/contracts';

const origin = 'https://bpaz.dev';

/** A page of the site, and what the map of the site says about it. */
interface SitePage {
  readonly path: string;
  readonly sitemap: {
    readonly alternateRefs: { href: string; hreflang: string }[];
    readonly lastmod?: string;
    readonly priority: number;
  };
}

/** The same page in each language, and which one is for who speaks none of them. */
function pageIn(locale: Locale, path: string, priority: number, lastmod?: string): SitePage {
  const languages: readonly (readonly [hreflang: string, locale: Locale])[] = [
    ...locales.map((other) => [other, other] as const),
    ['x-default', defaultLocale],
  ];
  const alternateRefs = languages.map(([hreflang, other]) => ({
    href: `${origin}/${other}${path}`,
    hreflang,
  }));
  return {
    path: `/${locale}${path}`,
    sitemap: { alternateRefs, priority, ...(lastmod === undefined ? {} : { lastmod }) },
  };
}

/** Every page that has an address: the sections, the articles that are out and the places of the map. */
export const prerenderedPages: readonly SitePage[] = locales.flatMap((locale) => [
  pageIn(locale, '', 1),
  pageIn(locale, '/about', 0.9),
  pageIn(locale, '/writing', 0.9),
  ...listArticles(locale, { drafts: false }).map(({ slug, published }) =>
    pageIn(locale, `/writing/${slug}`, 0.8, published),
  ),
  pageIn(locale, '/world', 0.8),
  pageIn(locale, '/making', 0.6),
  pageIn(locale, '/connect', 0.6),
  ...placeIds.map((place) => pageIn(locale, `/world/${place}`, 0.5)),
  pageIn(locale, '/privacy', 0.2),
]);

/** Written once too, but they are not pages: no search engine has to show them. */
export const otherFiles: readonly string[] = locales.flatMap((locale) => [
  `/${locale}/feed.xml`,
  `/${locale}/site.webmanifest`,
]);
