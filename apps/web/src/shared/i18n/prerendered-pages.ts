import { locales, toPublicPath } from '@bpaz/contracts';

const pages = ['', '/writing', '/about', '/world', '/making', '/privacy'];

/** The rest of the pages are found by following links from these. */
export const prerenderedPages: readonly string[] = locales.flatMap((locale) =>
  pages.map((page) => toPublicPath(`/${locale}${page}`)),
);

/** Written once too, but they are not pages: no search engine has to show them. */
export const feeds: readonly string[] = locales.map((locale) => `/${locale}/feed.xml`);
