import { type Locale, toPublicPath } from '@bpaz/contracts';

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
  alternateName: 'Borja Paz',
  url: origin,
  jobTitle: profile.role,
  worksFor: { '@type': 'Organization', name: profile.company },
  alumniOf: { '@type': 'CollegeOrUniversity', name: 'Universidade de Vigo' },
  knowsAbout: profile.skills,
  knowsLanguage: ['gl', 'es', 'en'],
  sameAs: Object.values(profile.profiles),
};

export function siteData(locale: Locale): object {
  const { meta } = siteTexts[locale];
  return {
    '@context': context,
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${origin}/#site`,
        url: `${origin}/${locale}`,
        name: 'Borja Paz',
        description: meta.description,
        inLanguage: locale,
        author: { '@id': person['@id'] },
      },
      person,
    ],
  };
}

export function profileData(locale: Locale): object {
  return {
    '@context': context,
    '@type': 'ProfilePage',
    url: origin + toPublicPath(`/${locale}/about`),
    inLanguage: locale,
    mainEntity: person,
  };
}

export function articleData(
  { slug, title, summary, published, topic, locale }: ArticleSummary,
  reader: Locale,
): object {
  const address = origin + toPublicPath(`/${reader}/writing/${slug}`);
  return {
    '@context': context,
    '@type': 'BlogPosting',
    mainEntityOfPage: address,
    url: address,
    headline: title,
    description: summary,
    datePublished: published,
    inLanguage: locale,
    articleSection: siteTexts[reader].writing.topics[topic],
    image: `${origin}/share.jpg`,
    author: person,
  };
}
