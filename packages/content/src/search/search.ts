import type { Answer, Citation } from '@bpaz/contracts';

export interface Findable {
  readonly id: string;
  readonly title: string;
  readonly text: string;
  readonly href: string;
  /** They help to find it and are never shown. */
  readonly otherWords?: string;
}

/** Words that say nothing about what is being asked, in the three languages and without accents. */
const emptyWords = new Set(
  `a al algo alguien ao aos as con como cual cuando da das de del dime do donde dos e el ella en es
  esta este eu fas fai ha hai has hay he hoxe la las le les lo los me mi mira muy na no nos o onde os
  para pero por que quen quien se ser si sobre su sus te ten tes tiene tienes un una unha uns y yo
  about an and are at be can did do does for from has have he his how i in is it me my not of on or
  she tell that the there this to was what when where which who why with you your`.split(/\s+/),
);

const accents = /\p{Diacritic}/gu;

export function wordsOf(text: string): string[] {
  return text
    .normalize('NFD')
    .replaceAll(accents, '')
    .toLowerCase()
    .split(/[^\p{Letter}\p{Number}]+/u)
    .filter((word) => word.length > 1 && !emptyWords.has(word));
}

/** Same root, near enough: "agentes" finds "agente". Enough for tens of texts, with no server. */
function matches(word: string, candidate: string): boolean {
  if (word.length < 4) return candidate === word;
  return candidate.startsWith(word.slice(0, Math.max(4, word.length - 2)));
}

export function search(question: string, library: readonly Findable[], limit = 3): Findable[] {
  const words = [...new Set(wordsOf(question))];
  return library
    .map((entry) => {
      const title = wordsOf(entry.title);
      const text = wordsOf(`${entry.text} ${entry.otherWords ?? ''}`);
      const score = words.reduce((total, word) => {
        const inTitle = title.some((candidate) => matches(word, candidate)) ? 5 : 0;
        const inText = text.filter((candidate) => matches(word, candidate)).length;
        return total + inTitle + Math.min(3, inText);
      }, 0);
      return { entry, score };
    })
    .filter(({ score }) => score > 0)
    .toSorted((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ entry }) => entry);
}

export interface SearchTexts {
  readonly found: string;
  readonly nothing: string;
}

/** What Jen says when no model is available. The site never depends on one. */
export function answerFromSearch(
  question: string,
  library: readonly Findable[],
  texts: SearchTexts,
): Answer {
  const citations: Citation[] = search(question, library).map(({ id, title, href }) => ({
    id,
    title,
    href,
  }));
  return { text: citations.length > 0 ? texts.found : texts.nothing, citations, source: 'search' };
}
