import { listArticles, siteTexts } from '../../packages/content/src/index.ts';
import { locales } from '../../packages/contracts/src/index.ts';

/** What the picture of each page says when it is shared: `about-es` and its title. */
export function sharedTitles(): Readonly<Record<string, string>> {
  const titles: Record<string, string> = {};
  for (const locale of locales) {
    for (const [name, { title }] of Object.entries(siteTexts[locale].meta.pages)) {
      titles[`${name}-${locale}`] = title;
    }
    // Nobody shares a draft, and its title may still change
    for (const { slug, title } of listArticles(locale, { drafts: false })) {
      titles[`${slug}-${locale}`] = title;
    }
  }
  return titles;
}

/** What they said when they were drawn. A title that changes asks for `pnpm banner`. */
export const drawnTitles = new URL('shared-titles.json', import.meta.url);
