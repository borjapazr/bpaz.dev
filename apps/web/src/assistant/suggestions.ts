import type { SiteText, Suggestion } from '@bpaz/content';
import type { Page } from '@bpaz/contracts';

/** How many things she offers to who does not know where to begin. */
export const offered = 4;

const wishes = ['night', 'day', 'rain', 'clear'] as const;
type Wish = (typeof wishes)[number];
export const isOfTheSky = (about: Starter['about']): about is Wish =>
  wishes.some((wish) => wish === about);
/** One of the ones of a page, or something to ask of the sky of the map. */
export interface Starter {
  readonly about: Suggestion['about'] | Wish;
  readonly question: string;
}

/** How the map is now, for whoever is looking at it. */
export interface Sky {
  readonly isNight: boolean;
  readonly isWet: boolean;
}

/** What can be asked of the sky, and is not already so. */
function skyToAskFor({ isNight, isWet }: Sky, turn: number): Wish {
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
): readonly Starter[] {
  const all = suggestions[page];
  const wish = sky && skyToAskFor(sky, turn);
  const ofTheSky = wish ? [{ about: wish, question: skySuggestions[wish] }] : [];
  const many = offered - ofTheSky.length;
  const first = (turn * many) % all.length;
  const inTurn = [...all.slice(first), ...all.slice(0, first)];
  const isNew = ({ question }: Starter) => !asked.includes(question);
  const fresh = [...inTurn.filter(isNew), ...inTurn.filter((one) => !isNew(one))];
  return [...fresh.slice(0, many), ...ofTheSky];
}
