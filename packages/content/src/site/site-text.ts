import type { Page, PlaceId } from '@bpaz/contracts';

interface Titled {
  readonly title: string;
  readonly text: string;
}

export interface CuriosityFact extends Titled {
  readonly year: string;
  readonly place: PlaceId;
}

export interface CareerStage extends Titled {
  readonly when: string;
  readonly place: PlaceId;
  readonly current?: boolean;
}

export interface Project extends Titled {
  readonly href: string;
}

/** Every text of the site that is neither an article nor a place. */
export interface SiteText {
  readonly meta: { readonly title: string; readonly description: string };
  readonly navigation: {
    readonly label: string;
    readonly home: string;
    readonly writing: string;
    readonly about: string;
    readonly world: string;
    /** For the bar on a phone. */
    readonly worldShort: string;
    readonly language: string;
    readonly skip: string;
    readonly newTab: string;
  };
  readonly theme: { readonly toDark: string; readonly toLight: string };
  readonly home: {
    readonly lead: string;
    /** What he does, for whom, and where he comes from. */
    readonly trade: { readonly role: string; readonly at: string; readonly from: string };
    readonly enter: string;
    readonly read: string;
    readonly latest: string;
    readonly allArticles: string;
    readonly curiosity: string;
    readonly facts: readonly CuriosityFact[];
    readonly problem: string;
    readonly problemText: string;
    readonly principles: readonly Titled[];
    readonly myWay: string;
    readonly askJen: string;
    readonly askJenText: readonly string[];
    readonly climb: string;
  };
  readonly writing: {
    readonly title: string;
    readonly lead: string;
    readonly empty: string;
    readonly draft: string;
    readonly contents: string;
    readonly notes: string;
    readonly back: string;
    readonly minutes: (count: number) => string;
    readonly onlyIn: string;
  };
  readonly about: {
    readonly title: string;
    readonly lead: string;
    readonly drive: string;
    readonly way: string;
    readonly stages: readonly CareerStage[];
    readonly forFun: string;
    readonly projects: readonly Project[];
    readonly quote: { readonly text: string; readonly author: string };
    readonly toolbox: string;
    readonly tools: readonly Titled[];
    readonly talk: string;
    readonly talkText: string;
  };
  readonly world: {
    readonly title: string;
    readonly lead: string;
    readonly places: string;
    readonly loading: (percent: number) => string;
    readonly failed: string;
    readonly overview: string;
    readonly close: string;
    readonly hint: string;
    readonly hintTouch: string;
    readonly controls: {
      readonly label: string;
      /** What the compass says of itself. The direction comes from `headings`. */
      readonly compass: (heading: string) => string;
      readonly headings: Readonly<
        Record<
          | 'north'
          | 'northeast'
          | 'east'
          | 'southeast'
          | 'south'
          | 'southwest'
          | 'west'
          | 'northwest',
          string
        >
      >;
      /** The letter of the north on the compass. */
      readonly north: string;
      readonly zoom: string;
      readonly fromAbove: string;
      readonly fromTheSide: string;
      readonly fold: string;
      readonly unfold: string;
    };
  };
  readonly jen: {
    readonly name: string;
    readonly hello: string;
    readonly placeholder: string;
    readonly send: string;
    readonly thinking: string;
    readonly nothing: string;
    readonly found: string;
    readonly sources: string;
    readonly tap: string;
    /** What to ask her from each page. She can answer every one with no model. */
    readonly suggestions: Readonly<Record<Page, readonly string[]>>;
    readonly going: (where: string) => string;
    readonly done: string;
    readonly kinds: Readonly<Record<'article' | 'place' | 'stage', string>>;
    readonly startOver: string;
    readonly close: string;
  };
  readonly notFound: { readonly title: string; readonly text: string; readonly back: string };
  readonly credits: string;
}
