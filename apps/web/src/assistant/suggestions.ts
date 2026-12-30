import type { SiteText } from '@bpaz/content';
import type { Page } from '@bpaz/contracts';

/** How many things she offers to who does not know where to begin. */
export const offered = 3;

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
): readonly string[] {
  const all = suggestions[page];
  const ofTheSky = sky ? skySuggestions[skyToAskFor(sky, turn)] : null;
  const many = ofTheSky === null ? offered : offered - 1;
  const first = (turn * many) % all.length;
  const inTurn = [...all.slice(first), ...all.slice(0, first)];
  const isNew = (question: string) => !asked.includes(question);
  const fresh = [...inTurn.filter(isNew), ...inTurn.filter((question) => !isNew(question))];
  return [...fresh.slice(0, many), ...(ofTheSky === null ? [] : [ofTheSky])];
}
