import type {
  BuiltId,
  FieldState,
  Page,
  PlaceId,
  SpotId,
  WeatherId,
  ZoneId,
} from '@bpaz/contracts';

import type { Topic } from '../articles/article.ts';
import type { Manner } from '../search/manners.ts';

/** What a source can be. It is the first half of its id: `place:vigo`. */
export type SourceKind =
  | 'article'
  | 'place'
  | 'stage'
  | 'project'
  | 'tool'
  | 'fact'
  | 'making'
  | 'connect'
  | 'privacy'
  | 'festival'
  | 'guide';

interface Titled {
  readonly title: string;
  readonly text: string;
}

export interface CuriosityFact extends Titled {
  readonly year: string;
  readonly place: PlaceId;
}

/** A part of a stage: a project, or some years of it. */
interface Step extends Titled {
  readonly when?: string;
}

export interface CareerStage extends Titled {
  readonly when: string;
  readonly place: PlaceId;
  /** Its own building, which the light looks for while this is read. */
  readonly shows: SpotId;
  readonly current?: boolean;
  /** What he did there, from the last thing to the first. */
  readonly did?: readonly Step[];
  readonly tools?: readonly string[];
}

export interface Project extends Titled {
  readonly year: string;
  readonly tools: readonly string[];
  /** Not all of them are still on the internet. */
  readonly href?: string;
  readonly shows: SpotId;
}

/** Something that Jen offers to be asked, and what it is about: whoever shows it gives it a drawing. */
export interface Suggestion {
  readonly about: 'him' | 'place' | 'lesson' | 'site' | 'jen' | 'yours';
  readonly question: string;
}

/** Every text of the site that is neither an article nor a place. */
export interface SiteText {
  /** What search engines and whoever shares a link see: who the page is about goes in its title. */
  readonly meta: {
    readonly title: string;
    readonly description: string;
    readonly pages: Readonly<
      Record<
        'about' | 'writing' | 'world' | 'making' | 'connect' | 'privacy',
        { readonly title: string; readonly description: string }
      >
    >;
    /** The title of a place of the map. */
    readonly onTheMap: (place: string) => string;
    /** What is in the picture of a shared link, for who cannot see it. */
    readonly share: string;
  };
  readonly navigation: {
    readonly label: string;
    readonly home: string;
    readonly writing: string;
    readonly about: string;
    readonly world: string;
    /** For the bar on a phone. */
    readonly worldShort: string;
    /** Out of the world, to the page where they came from. */
    readonly back: string;
    readonly backShort: string;
    readonly language: string;
    readonly skip: string;
    readonly newTab: string;
  };
  readonly theme: { readonly toDark: string; readonly toLight: string };
  readonly home: {
    readonly lead: string;
    /** His title, as he writes it in his résumé, for whom he works, and what that means. */
    readonly trade: { readonly role: string; readonly at: string; readonly about: string };
    readonly enter: string;
    readonly read: string;
    readonly latest: string;
    readonly allArticles: string;
    readonly curiosity: string;
    /** Where they lead, before anybody presses one. */
    readonly curiosityText: string;
    readonly facts: readonly CuriosityFact[];
    readonly problem: string;
    readonly problemText: string;
    readonly principles: readonly Titled[];
    readonly myWay: string;
    readonly askJen: string;
    readonly askJenText: readonly string[];
    readonly climb: string;
  };
  readonly trailer: {
    readonly title: string;
    readonly text: string;
    readonly play: string;
    /** What is seen in it, for who cannot see it. */
    readonly shows: string;
  };
  /** Over the list of what a long page has inside. */
  readonly onThisPage: string;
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
    /** Above the list, when there is more than one topic. */
    readonly topics: Readonly<Record<Topic, string>>;
    readonly topic: string;
    readonly allTopics: string;
    readonly onTheMap: string;
    readonly share: string;
    /** What the same button says for a moment, where it copies the address. */
    readonly copied: string;
    readonly feed: string;
  };
  readonly about: {
    readonly title: string;
    readonly lead: string;
    readonly drive: string;
    readonly team: string;
    readonly way: string;
    /** The same path, on the map. */
    readonly walk: string;
    readonly stages: readonly CareerStage[];
    readonly forFun: string;
    readonly projects: readonly Project[];
    readonly craft: string;
    readonly habits: readonly Titled[];
    readonly quote: { readonly text: string; readonly author: string };
    readonly toolbox: string;
    readonly toolboxLead: string;
    readonly tools: readonly Titled[];
    readonly talk: string;
    readonly talkText: string;
  };
  readonly world: {
    readonly title: string;
    readonly lead: string;
    readonly places: string;
    /** The parts of the country, and what else there is in the one where a place is. */
    readonly zones: Readonly<Record<ZoneId, string>>;
    readonly near: string;
    readonly loading: (percent: number) => string;
    /** Everything is here, and it is about to be seen. */
    readonly almost: string;
    /** The network has gone in the middle, and it goes on as soon as it is back. */
    readonly waiting: string;
    readonly failed: string;
    /** The device needed the memory of the map more than once, and nobody insists until they are asked. */
    readonly lost: { readonly text: string; readonly open: string };
    readonly overview: string;
    readonly close: string;
    readonly hint: string;
    readonly hintTouch: string;
    readonly tour: {
      readonly name: string;
      readonly stop: (number: number, total: number) => string;
      readonly next: string;
      readonly previous: string;
      readonly leave: string;
    };
    /** The hour and the weather of the map. */
    readonly sky: {
      readonly label: (hour: string, weather: string) => string;
      readonly title: string;
      /** The hour is the one of Galicia. The weather too, or made up when nobody knows it. */
      readonly real: string;
      readonly invented: string;
      /** Who says what the weather is like. Its licence asks for it, wherever it is shown. */
      readonly source: string;
      readonly chosen: string;
      readonly hour: string;
      readonly weather: string;
      readonly weathers: Readonly<Record<WeatherId, string>>;
      /** What the year brings: the one of today, and the rest to see them whenever one wants. */
      readonly year: string;
      readonly today: (festival: string) => string;
      readonly now: string;
    };
    /** What the cornfield is doing today, under what its card always says. */
    readonly field: Readonly<Record<FieldState, string>>;
    readonly sound: { readonly on: string; readonly off: string };
    /** Each article is one, and the ones that nobody has written yet wait. */
    readonly buoys: {
      readonly title: string;
      readonly others: string;
      readonly read: string;
    };
    /** A stamp for each place, as on the Camino. */
    readonly credential: {
      readonly title: string;
      readonly lead: string;
      readonly stamp: (name: string) => string;
      /** For the ones that nobody tells. */
      readonly hidden: string;
    };
    /** How many of all: the stamps of the credential, the secrets of the notebook. */
    readonly some: (count: number, total: number) => string;
    /** The notebook only appears when somebody has found the first one. */
    readonly secrets: {
      readonly title: string;
      /** Of a place of the album that is still empty. */
      readonly missing: (number: number) => string;
      /** Jen says it after what she has to say about the secret itself. */
      readonly found: (found: number, total: number) => string;
    };
    /** Five agents build the map in front of the visitor, the first time. */
    readonly entrance: {
      readonly label: string;
      readonly skip: string;
      readonly again: string;
      readonly built: Readonly<Record<BuiltId, string>>;
    };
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
      readonly turn: string;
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
    /** Who she is and what she knows of, before anybody asks. */
    readonly lead: string;
    readonly placeholder: string;
    readonly send: string;
    /** What she does while the answer comes, one thing after another. The last one is for when it takes long. */
    readonly thinking: readonly string[];
    readonly nothing: string;
    /** To who says hello, asks how she is, thanks her, goes away or says something kind. */
    readonly manners: Readonly<Record<Manner, string>>;
    /** What she says to who asks for something that is not about the site. Never always the same. */
    readonly notMine: readonly string[];
    readonly found: string;
    readonly sources: string;
    readonly tap: string;
    /** What to ask her from each page. She can answer every one with no model. */
    readonly suggestions: Readonly<Record<Page, readonly Suggestion[]>>;
    /** What each suggestion is about, in two words. */
    readonly about: Readonly<Record<Suggestion['about'] | 'sky', string>>;
    /** What can be asked of the sky of the map. Only what it is not already. */
    readonly skySuggestions: Readonly<Record<'night' | 'day' | 'rain' | 'clear', string>>;
    readonly going: (where: string) => string;
    /** The same, when it is somewhere else: she says it and a button takes them. */
    readonly offered: (where: string) => string;
    /** Under the name of what is not on this page, but on the map. */
    readonly onTheMap: string;
    readonly done: string;
    readonly kinds: Readonly<Record<SourceKind, string>>;
    /** While she looks for something else. */
    readonly searching: (words: string) => string;
    readonly tour: { readonly start: string; readonly stops: (count: number) => string };
    readonly startOver: string;
    readonly close: string;
    /** Before anything is written: what happens with it. */
    readonly keepsNothing: { readonly title: string; readonly text: string };
    /** The way to the page that says how to connect. */
    readonly bringYours: { readonly title: string; readonly text: string };
  };
  readonly notFound: { readonly title: string; readonly text: string; readonly back: string };
  /** Something has failed, and it is ours. */
  readonly mishap: { readonly title: string; readonly text: string; readonly again: string };
  readonly footer: {
    readonly find: string;
    readonly feed: string;
    readonly inside: string;
    readonly code: string;
    readonly noCookies: string;
    /** Of a version, for who does not see it and only hears its number. */
    readonly news: string;
    /** What goes before the names of whoever made the data. */
    readonly map: string;
  };
  readonly making: string;
  /** How to come in with an assistant, a reader or a program. */
  readonly connect: string;
  readonly privacy: string;
}
