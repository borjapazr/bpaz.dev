import type { Answer, Citation } from '@bpaz/contracts';

import { type Manner, mannerIn } from './manners.ts';
import { plain } from './plain.ts';

export interface Findable {
  readonly id: string;
  readonly title: string;
  readonly text: string;
  readonly href: string;
  /** They help to find it and are never shown. "Where" or "how" say what kind of answer it is. */
  readonly otherWords?: string;
}

/** Words that say nothing about what is being asked, in the three languages and without accents. */
const emptyWords = new Set(
  `a al algo alguien ao aos as con como cual cuando da das de del dime do donde dos e el ella en es
  esta este eu fas fai ha hai has hay he hoxe la las le les lo los me mi mira muy na no nos o onde os
  para pero por que quen quien se ser si sobre su sus te ten tes tiene tienes un una unha uns y yo
  hizo hecho fixo feito made
  about an and are at be can did do does for from has have he his how i in is it me my not of on or
  she tell that the there this to was what when where which who why with you your`.split(/\s+/),
);

/** They say what kind of answer is wanted: "where does he work" is not "how does he work". */
const questionWords = new Set(
  'quien quen who donde onde where como how cuando cando when'.split(' '),
);

function wordsOf(text: string): string[] {
  return plain(text)
    .split(' ')
    .filter((word) => word.length > 1 && !emptyWords.has(word));
}

/**
 * Same root, near enough: "agentes" finds "agente", but "work" does not find "workshop".
 * Enough for tens of texts, with no server.
 */
function matches(word: string, candidate: string): boolean {
  if (word.length < 4) return candidate === word;
  if (candidate.length - word.length > 3) return false;
  return candidate.startsWith(word.slice(0, Math.max(4, word.length - 2)));
}

/** Everything here is about him, so his name only counts when nothing else was asked. */
const owner = 'borja';

function wordsToFind(question: string): string[] {
  const others = [...new Set(wordsOf(question))].filter((word) => word !== owner);
  return others.length > 0 ? others : [owner];
}

export function search(question: string, library: readonly Findable[], limit = 3): Findable[] {
  const words = wordsToFind(question);
  const asked = plain(question)
    .split(' ')
    .filter((word) => questionWords.has(word));
  return library
    .map((entry) => {
      const title = wordsOf(entry.title);
      const text = wordsOf(entry.text);
      const others = plain(entry.otherWords ?? '').split(' ');
      const score = words.reduce((total, word) => {
        const inTitle = title.some((candidate) => matches(word, candidate)) ? 5 : 0;
        const inOthers = others.some((candidate) => matches(word, candidate)) ? 4 : 0;
        const inText = text.filter((candidate) => matches(word, candidate)).length;
        return total + inTitle + inOthers + Math.min(3, inText);
      }, 0);
      const isAskedLikeThat = score > 0 && asked.some((word) => others.includes(word));
      return { entry, score: score + (isAskedLikeThat ? 3 : 0) };
    })
    .filter(({ score }) => score > 0)
    .toSorted((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ entry }) => entry);
}

const longestExcerpt = 180;

/** The beginning of a text, without breaking a word. */
export function excerptOf(text: string): string {
  if (text.length <= longestExcerpt) return text;
  const cut = text.slice(0, longestExcerpt);
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:.]$/, '')}…`;
}

export interface SearchTexts {
  readonly found: string;
  readonly nothing: string;
  readonly manners: Readonly<Record<Manner, string>>;
}

/** What Jen says when no model is available. The site never depends on one. */
export function answerFromSearch(
  question: string,
  library: readonly Findable[],
  texts: SearchTexts,
): Answer {
  const manner = mannerIn(question);
  if (manner) return { text: texts.manners[manner], citations: [], source: 'search' };
  const citations: Citation[] = search(question, library).map(({ id, title, href, text }) => ({
    id,
    title,
    href,
    excerpt: excerptOf(text),
  }));
  return { text: citations.length > 0 ? texts.found : texts.nothing, citations, source: 'search' };
}
