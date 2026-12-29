import { type Locale } from '@bpaz/contracts';

import { wholeArticles } from '../../generated/whole-articles.ts';
import { type LibraryOptions, listArticles } from '../articles/library.ts';
import { siteTexts } from '../site/index.ts';

const origin = 'https://bpaz.dev';

const escape = (text: string) =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');

/** A reader opens the article far from here: what it links to has to have its whole address. */
const fromAnywhere = (html: string, address: string) =>
  html
    .replaceAll(/\b(href|src)="\/(?!\/)/g, `$1="${origin}/`)
    .replaceAll('href="#', `href="${address}#`);

const day = (date: string) => new Date(date).toUTCString();

/** The articles of a language as RSS, complete: whoever reads with an RSS reader reads them there. */
export function feedOf(locale: Locale, options: LibraryOptions): string {
  const { title, lead, topics } = siteTexts[locale].writing;
  const home = origin + `/${locale}/writing`;
  const items = listArticles(locale, options)
    .toSorted((one, other) => other.published.localeCompare(one.published))
    .map((article) => {
      const address = origin + `/${locale}/writing/${article.slug}`;
      const html = wholeArticles[`${article.slug}.${article.locale}`] ?? '';
      return `
    <item>
      <title>${escape(article.title)}</title>
      <link>${address}</link>
      <guid isPermaLink="true">${address}</guid>
      <pubDate>${day(article.published)}</pubDate>
      <category>${escape(topics[article.topic])}</category>
      <dc:creator>Borja Paz</dc:creator>
      <description>${escape(article.summary)}</description>
      <content:encoded>${escape(fromAnywhere(html, address))}</content:encoded>
    </item>`;
    });
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>Borja Paz · ${escape(title)}</title>
    <link>${home}</link>
    <description>${escape(lead)}</description>
    <language>${locale}</language>
    <atom:link href="${origin}/${locale}/feed.xml" rel="self" type="application/rss+xml"/>${items.join('')}
  </channel>
</rss>
`;
}
