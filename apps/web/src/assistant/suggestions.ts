import type { SiteText } from '@bpaz/content';
import type { Page } from '@bpaz/contracts';

/** How many things she offers to who does not know where to begin. */
export const offered = 4;

/** What a question is about: him, a place of the map, something to learn, this website, herself or who brings their own. */
export type About = 'person' | 'pin' | 'scroll' | 'web' | 'nest' | 'plug' | 'moon' | 'sun' | 'rain';

export interface Suggestion {
  readonly question: string;
  readonly about: About;
}

/** The same order as the questions of each page, that are the same in the three languages. */
export const aboutOf: Readonly<Record<Page, readonly About[]>> = {
  home: ['person', 'scroll', 'pin', 'person', 'scroll', 'web', 'person', 'pin', 'pin'],
  writing: ['person', 'scroll', 'pin', 'scroll', 'web', 'scroll', 'web', 'pin'],
  about: ['person', 'scroll', 'person', 'person', 'person', 'web', 'person', 'web', 'pin'],
  world: ['pin', 'scroll', 'pin', 'pin', 'pin', 'pin', 'scroll', 'person', 'pin', 'scroll'],
  making: ['pin', 'scroll', 'web', 'nest', 'web', 'web', 'person'],
  connect: ['plug', 'web', 'nest', 'web', 'scroll', 'plug'],
  privacy: ['web', 'nest', 'pin', 'person', 'web', 'person'],
};
const aboutTheSky = { night: 'moon', day: 'sun', rain: 'rain', clear: 'sun' } as const;

/** How the map is now, for whoever is looking at it. */
export interface Sky {
  readonly isNight: boolean;
  readonly isWet: boolean;
}

/** What can be asked of the sky, and is not already so. */
function skyToAskFor({ isNight, isWet }: Sky, turn: number): 'night' | 'day' | 'rain' | 'clear' {
  if (turn % 2 === 1) return isWet ? 'clear' : 'rain';
  return isNight ? 'day' : 'night';
}

/**
 * What Jen offers from a page. Each turn brings the next ones, so whoever begins again does not find the same, and what
 * has already been asked does not come back until there is nothing else. Over the map one of them is for its sky, and
 * never what it is already: she offered the night to who was in the middle of it.
 */
export function suggest(
  { suggestions, skySuggestions }: Pick<SiteText['jen'], 'suggestions' | 'skySuggestions'>,
  page: Page,
  { turn, asked, sky }: { turn: number; asked: readonly string[]; sky: Sky | null },
): readonly Suggestion[] {
  const all = suggestions[page].map((question, index) => ({
    question,
    about: aboutOf[page][index] ?? 'scroll',
  }));
  const wish = sky && skyToAskFor(sky, turn);
  const ofTheSky = wish ? [{ question: skySuggestions[wish], about: aboutTheSky[wish] }] : [];
  const many = offered - ofTheSky.length;
  const first = (turn * many) % all.length;
  const inTurn = [...all.slice(first), ...all.slice(0, first)];
  const isNew = ({ question }: Suggestion) => !asked.includes(question);
  const fresh = [...inTurn.filter(isNew), ...inTurn.filter((one) => !isNew(one))];
  return [...fresh.slice(0, many), ...ofTheSky];
}
