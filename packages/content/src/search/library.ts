import {
  festivalIds,
  isLocale,
  type Locale,
  type PlaceId,
  placeIds,
  placeIdSchema,
} from '@bpaz/contracts';

import { type LibraryOptions, listArticles } from '../articles/library.ts';
import { festivalTexts } from '../festivals/index.ts';
import { makingIds, makingTexts } from '../making/index.ts';
import { connectPages } from '../pages/index.ts';
import { noteIds, parchmentTexts } from '../parchment/index.ts';
import { placeTexts } from '../places/index.ts';
import { privacyIds, privacyTexts } from '../privacy/index.ts';
import { siteTexts } from '../site/index.ts';
import { visitTexts } from '../visit/index.ts';
import { otherWords } from './other-words.ts';
import type { Findable } from './search.ts';

type Entry = Omit<Findable, 'otherWords'>;

/** What the guided tour tells of a place, which is not on its card. */
function toldOnTheTour(locale: Locale, id: PlaceId): string[] {
  const stops: Partial<Readonly<Record<PlaceId, string>>> = visitTexts[locale].stops;
  const told = stops[id];
  return told === undefined ? [] : [told];
}

function placeEntry(locale: Locale, id: PlaceId): Entry {
  const { name, paragraphs, list, links = [] } = placeTexts[locale][id];
  return {
    id: `place:${id}`,
    title: name,
    text: [
      ...paragraphs,
      ...(list?.rows ?? []).map(({ term, text }) => `${term}: ${text}`),
      ...links.flatMap(({ label, text }) => (text ? [`${label}: ${text}`] : [])),
      ...toldOnTheTour(locale, id),
    ].join(' '),
    href: `/${locale}/world/${id}`,
  };
}

function articleEntries(locale: Locale, options: LibraryOptions): Entry[] {
  return listArticles(locale, options).map(({ slug, title, summary }) => ({
    id: `article:${slug}`,
    title,
    text: summary,
    href: `/${locale}/writing/${slug}`,
  }));
}

function aboutEntries(locale: Locale): Entry[] {
  const { about, home } = siteTexts[locale];
  const href = `/${locale}/about`;
  return [
    ...about.stages.map(({ title, when, text, did = [], tools = [] }) => ({
      id: `stage:${title}`,
      title,
      text: [
        `${when}. ${text}`,
        ...did.map((step) => `${[step.when, step.title].filter(Boolean).join(', ')}: ${step.text}`),
        ...(tools.length > 0 ? [`${tools.join(', ')}.`] : []),
      ].join(' '),
      href,
    })),
    ...about.projects.map(({ title, year, text, tools }) => ({
      id: `project:${title}`,
      title,
      text: `${year}. ${text} ${tools.join(', ')}.`,
      href,
    })),
    {
      id: 'tool:how',
      title: about.craft,
      text: [about.team, ...about.habits.map(({ title, text }) => `${title}: ${text}`)].join(' '),
      href,
    },
    // One thing, and not five: nobody asks about the database without asking about the rest
    {
      id: 'tool:all',
      title: about.toolbox,
      text: [about.toolboxLead, ...about.tools.map(({ title, text }) => `${title}: ${text}`)].join(
        ' ',
      ),
      href,
    },
    ...home.facts.map(({ year, title, text }) => ({
      id: `fact:${year}`,
      title,
      text: `${year}. ${text}`,
      href: `/${locale}`,
    })),
  ];
}

function makingEntries(locale: Locale): Entry[] {
  const { sections } = makingTexts[locale];
  const { title, text, shows } = siteTexts[locale].trailer;
  const href = `/${locale}/making`;
  return [
    ...makingIds.map((id) => ({
      id: `making:${id}`,
      title: sections[id].title,
      text: sections[id].text,
      href,
    })),
    { id: 'making:trailer', title, text: `${text} ${shows}`, href },
  ];
}

function festivalEntries(locale: Locale): Entry[] {
  return festivalIds.map((id) => ({
    id: `festival:${id}`,
    title: festivalTexts[locale][id].name,
    text: festivalTexts[locale][id].text,
    href: `/${locale}/world?festival=${id}`,
  }));
}

/** That there are secrets and where they are told. What they are, she does not say. */
function guideEntry(locale: Locale): Entry {
  const { title, lead, notes } = parchmentTexts[locale];
  return {
    id: 'guide:secrets',
    title,
    text: [
      `${siteTexts[locale].jen.kinds.guide}: ${lead}`,
      ...noteIds.map((id) => `${notes[id].title}: ${notes[id].text}`),
    ].join(' '),
    href: `/${locale}/world?open=parchment`,
  };
}

function privacyEntries(locale: Locale): Entry[] {
  const { sections } = privacyTexts[locale];
  return privacyIds.map((id) => ({
    id: `privacy:${id}`,
    title: sections[id].title,
    text: sections[id].text.join(' '),
    href: `/${locale}/privacy`,
  }));
}

/** The parts have no name of their own, so they are called by their place, which is the same in the three languages. */
const connectEntries = (locale: Locale): Entry[] =>
  connectPages[locale].sections.map(({ title, text }, index) => ({
    id: `connect:${index + 1}`,
    title,
    text,
    href: `/${locale}/connect`,
  }));

const withOtherWords = (entry: Entry, locale: Locale): Findable => ({
  ...entry,
  otherWords: otherWords[entry.id]?.[locale] ?? '',
});

/** Everything Jen can bring, with its address in the language of the visitor. */
export function libraryFor(locale: Locale, options: LibraryOptions): Findable[] {
  return [
    ...articleEntries(locale, options),
    ...placeIds.map((id) => placeEntry(locale, id)),
    ...aboutEntries(locale),
    ...makingEntries(locale),
    ...connectEntries(locale),
    ...privacyEntries(locale),
    ...festivalEntries(locale),
    guideEntry(locale),
  ].map((entry) => withOtherWords(entry, locale));
}

/** His path, stage by stage. Most questions are about it, however they are asked. */
export function careerFor(locale: Locale, options: LibraryOptions): Findable[] {
  return libraryFor(locale, options).filter(({ id }) => id.startsWith('stage:'));
}

/** What a page is about, if it is about one thing: so that "this" and "here" mean something. */
export function entryAt(address: string, options: LibraryOptions): Findable | null {
  const [, locale, section, name] = address.split('/');
  if (!isLocale(locale) || name === undefined) return null;
  if (section === 'world') {
    const place = placeIdSchema.safeParse(name);
    return place.success ? withOtherWords(placeEntry(locale, place.data), locale) : null;
  }
  const article = articleEntries(locale, options).find(({ id }) => id === `article:${name}`);
  return section === 'writing' && article ? withOtherWords(article, locale) : null;
}
