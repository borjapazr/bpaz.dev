import { locales, toPublicPath } from '@bpaz/contracts';

const pages = ['', '/writing', '/about', '/world'];

/** The rest of the pages are found by following links from these. */
export const prerenderedPages: readonly string[] = locales.flatMap((locale) =>
  pages.map((page) => toPublicPath(`/${locale}${page}`)),
);
