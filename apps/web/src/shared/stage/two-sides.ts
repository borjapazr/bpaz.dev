import type { Page, PlaceId } from '@bpaz/contracts';

/**
 * The site has two sides, the website and the world, and both say the same things. A section of the bar
 * takes to that thing on the side where one is; only the last button changes side, and it keeps what one
 * was looking at.
 */
export type Section = 'home' | 'writing' | 'about';

/** What somebody is looking at, on either side. */
export interface Here {
  readonly page: Page;
  /** An article that they are reading, or whose buoy they are looking at. */
  readonly article?: string | undefined;
  readonly place?: PlaceId | undefined;
  /** What the map has open: the buoys of the articles, or something that is not of any section. */
  readonly open?: 'buoys' | 'something else' | undefined;
}

/** Where a button leads. An article may be of either side. */
export type There =
  | { readonly side: 'website'; readonly page: Exclude<Page, 'world'>; readonly article?: string }
  | {
      readonly side: 'world';
      readonly place?: PlaceId;
      readonly article?: string;
      readonly open?: 'buoys';
    };

export const isInTheWorld = ({ page }: Here): boolean => page === 'world';

/** Which section one is in. A town, a festival or how the site is made are of none. */
export function sectionOf({ page, article, place, open }: Here): Section | null {
  if (page !== 'world')
    return page === 'home' || page === 'writing' || page === 'about' ? page : null;
  if (place) return place === 'borja' ? 'about' : null;
  if (article !== undefined || open === 'buoys') return 'writing';
  return open ? null : 'home';
}

/** Him, in his square; his articles, afloat; and everything, from above. */
const inTheWorld: Readonly<Record<Section, There>> = {
  home: { side: 'world' },
  writing: { side: 'world', open: 'buoys' },
  about: { side: 'world', place: 'borja' },
};

/** A section, without leaving the side where one is. */
export const sectionFrom = (here: Here, section: Section): There =>
  isInTheWorld(here) ? inTheWorld[section] : { side: 'website', page: section };

/**
 * The same thing on the other side. What has no page of its own, as a town, goes back to the one where
 * they were before entering: `last`.
 */
export function otherSideOf(here: Here, last: Here = { page: 'home' }): There {
  const section = sectionOf(here);
  const { article } = here;
  if (!isInTheWorld(here)) {
    if (section === 'writing' && article !== undefined) return { side: 'world', article };
    return section ? inTheWorld[section] : { side: 'world' };
  }
  if (section === 'writing' && article !== undefined)
    return { side: 'website', page: 'writing', article };
  const wasSection = sectionOf(last);
  // From above one sees everything, also what is of no section
  if (section && !(section === 'home' && wasSection === null))
    return { side: 'website', page: section };
  if (last.page === 'world') return { side: 'website', page: 'home' };
  return {
    side: 'website',
    page: last.page,
    ...(last.article === undefined ? {} : { article: last.article }),
  };
}

/** The same, for an address: the first thing in it is the language. */
export const isWorldAddress = ({ pathname }: { readonly pathname: string }): boolean =>
  pathname.split('/')[2] === 'world';
