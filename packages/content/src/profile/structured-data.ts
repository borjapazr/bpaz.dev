import { type Locale } from '@bpaz/contracts';

import type { ArticleSummary } from '../articles/article.ts';
import { siteTexts } from '../site/index.ts';
import { profile } from './profile.ts';

const { url: origin } = profile;
const context = 'https://schema.org';

/** Borja, as search engines want him. The same facts that the page already says, and no more. */
const person = {
  '@type': 'Person',
  '@id': `${origin}/#borja`,
  name: profile.name,
  alternateName: ['Borja Paz', 'borjapazr'],
  url: origin,
  image: `${origin}/share.jpg`,
  jobTitle: profile.role,
  worksFor: { '@type': 'Organization', name: profile.company, url: 'https://www.inditex.com' },
  alumniOf: { '@type': 'CollegeOrUniversity', name: 'Universidade de Vigo' },
  // Where he lives says no more than the site: the country, and not the house
  homeLocation: { '@type': 'AdministrativeArea', name: profile.location },
  knowsAbout: [...new Set([...profile.skills, ...profile.interests])],
  knowsLanguage: ['gl', 'es', 'en'],
  sameAs: Object.values(profile.profiles),
};
/** Whoever has already been told about needs no more than their name. */
const him = { '@id': person['@id'] };
const site = { '@id': `${origin}/#site` };

const addressOf = (locale: Locale, path = '') => `${origin}/${locale}${path}`;

/** The way from the first page to this one. */
function breadcrumbs(locale: Locale, steps: readonly (readonly [name: string, path: string])[]) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: [['Borja Paz', ''] as const, ...steps].map(([name, path], index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name,
      item: addressOf(locale, path),
    })),
  };
}

/** The film of the site. Its files are made by `tools/film/publish.ts`. */
const trailer = (locale: Locale) => ({
  '@type': 'VideoObject',
  '@id': `${origin}/#trailer`,
  name: `${siteTexts[locale].trailer.title} · Borja Paz`,
  description: siteTexts[locale].trailer.shows,
  thumbnailUrl: `${origin}/trailer/poster.jpg`,
  contentUrl: `${origin}/trailer/trailer.mp4`,
  uploadDate: '2026-12-28T09:00:00+01:00',
  duration: 'PT1M33S',
  author: him,
});

export function siteData(locale: Locale): object {
  const { meta } = siteTexts[locale];
  return {
    '@context': context,
    '@graph': [
      {
        '@type': 'WebSite',
        ...site,
        url: addressOf(locale),
        name: 'Borja Paz',
        alternateName: 'bpaz.dev',
        description: meta.description,
        inLanguage: locale,
        author: him,
        publisher: him,
      },
      person,
      trailer(locale),
    ],
  };
}

export function profileData(locale: Locale): object {
  const { title, description } = siteTexts[locale].meta.pages.about;
  return {
    '@context': context,
    '@graph': [
      {
        '@type': 'ProfilePage',
        url: addressOf(locale, '/about'),
        name: title,
        description,
        inLanguage: locale,
        isPartOf: site,
        mainEntity: person,
      },
      breadcrumbs(locale, [[siteTexts[locale].navigation.about, '/about']]),
    ],
  };
}

/** A page with nothing special about it, or a place of the map. */
export function pageData(locale: Locale, path: string, name: string): object {
  const { meta, navigation } = siteTexts[locale];
  const isPlace = path.startsWith('/world/');
  return {
    '@context': context,
    '@graph': [
      {
        '@type': 'WebPage',
        url: addressOf(locale, path),
        name,
        inLanguage: locale,
        isPartOf: site,
        author: him,
        primaryImageOfPage: { '@type': 'ImageObject', url: `${origin}/share.jpg` },
      },
      breadcrumbs(locale, [
        ...(isPlace ? [[navigation.world, '/world'] as const] : []),
        [isPlace ? name : name.replace(meta.pages.world.title, navigation.world), path],
      ]),
    ],
  };
}

const postOf = (
  { slug, title, summary, published, topic, locale }: ArticleSummary,
  reader: Locale,
) => ({
  '@type': 'BlogPosting',
  '@id': `${addressOf(reader, `/writing/${slug}`)}#article`,
  url: addressOf(reader, `/writing/${slug}`),
  headline: title,
  description: summary,
  datePublished: published,
  dateModified: published,
  inLanguage: locale,
  articleSection: siteTexts[reader].writing.topics[topic],
  image: `${origin}/share/${slug}-${reader}.jpg`,
  author: him,
});

export function blogData(locale: Locale, articles: readonly ArticleSummary[]): object {
  const { meta, writing } = siteTexts[locale];
  return {
    '@context': context,
    '@graph': [
      {
        '@type': 'Blog',
        '@id': `${addressOf(locale, '/writing')}#blog`,
        url: addressOf(locale, '/writing'),
        name: writing.title,
        description: meta.pages.writing.description,
        inLanguage: locale,
        isPartOf: site,
        author: him,
        blogPost: articles.map((article) => postOf(article, locale)),
      },
      person,
      breadcrumbs(locale, [[writing.title, '/writing']]),
    ],
  };
}

export function articleData(article: ArticleSummary, reader: Locale): object {
  const { writing } = siteTexts[reader];
  const path = `/writing/${article.slug}`;
  return {
    '@context': context,
    '@graph': [
      {
        ...postOf(article, reader),
        mainEntityOfPage: addressOf(reader, path),
        isPartOf: { '@id': `${addressOf(reader, '/writing')}#blog` },
        publisher: him,
        timeRequired: `PT${article.minutes}M`,
      },
      person,
      breadcrumbs(reader, [
        [writing.title, '/writing'],
        [article.title, path],
      ]),
    ],
  };
}
