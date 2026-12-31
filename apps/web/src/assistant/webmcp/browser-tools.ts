import { libraryFor, search } from '@bpaz/content';
import {
  type Action,
  type Answer,
  isLocale,
  type Locale,
  festivalIdSchema,
  localeSchema,
  mapMoveSchema,
  maximumQuestionLength,
  momentSchema,
  type Page,
  pageSchema,
  placeIdSchema,
  secretIdSchema,
  tourStepSchema,
  weatherIdSchema,
} from '@bpaz/contracts';
import { z } from 'zod';

import { showDrafts } from '../../shared/show-drafts.ts';
import { mapRemote } from '../../shared/stage/map-remote.ts';
import { currentTheme } from '../../shared/theme/theme.ts';
import { addressOfAction } from '../address-of-action.ts';

/** What the page lets an agent do. The same as a person can: there is nothing here to break. */
export interface Site {
  readonly locale: Locale;
  /** Done when the visitor can see it. */
  readonly act: (action: Action) => Promise<void>;
  /** Asks Jen in the conversation, where the visitor sees it. */
  readonly ask: (question: string) => Promise<Answer | null>;
  readonly open: (address: string) => Promise<void>;
}

export interface BrowserTool {
  readonly name: string;
  readonly title: string;
  readonly description: string;
  readonly input: z.ZodObject;
  readonly output: z.ZodType;
  /** Nothing changes on the screen. */
  readonly isReadOnly: boolean;
  readonly run: (input: unknown, signal: AbortSignal) => Promise<unknown>;
}

interface Definition<Input extends z.ZodObject, Output extends z.ZodType> {
  readonly name: string;
  readonly title: string;
  readonly description: string;
  readonly input: Input;
  readonly output: Output;
  readonly isReadOnly?: boolean;
  readonly run: (
    input: z.infer<Input>,
    signal: AbortSignal,
  ) => Promise<z.infer<Output> | Problem> | z.infer<Output> | Problem;
}

/** Given back and not thrown: what is thrown reaches the agent as an error with no reason. */
export interface Problem {
  readonly error: string;
}

function define<Input extends z.ZodObject, Output extends z.ZodType>({
  isReadOnly = false,
  run,
  ...tool
}: Definition<Input, Output>): BrowserTool {
  return {
    ...tool,
    isReadOnly,
    run: async (input, signal) => {
      const given = tool.input.safeParse(input);
      return given.success ? run(given.data, signal) : { error: z.prettifyError(given.error) };
    },
  };
}

/** An answer of a tool has room for some 1,500 characters. */
const mostResults = 5;
const longestExcerpt = 150;
const longestPiece = 1200;

/** Every page by its name, so that a new one is never left out of what an agent is told. */
const pageNames = pageSchema.options.join(', ');

const sourceSchema = z.object({ title: z.string(), address: z.string() });
const doneSchema = z.object({ nowAt: z.string() });

const shortened = (text: string) =>
  text.length > longestExcerpt ? `${text.slice(0, longestExcerpt).trimEnd()}…` : text;

/** A page by its name, or any address that a search has given. Null when there is no such thing. */
function addressOf(page: string, locale: Locale): string | null {
  const named = pageSchema.safeParse(page).data;
  if (named) return addressOfAction({ type: 'open-page', page: named }, locale, '');
  const { pathname } = new URL(page, 'https://bpaz.dev');
  const [, spoken] = pathname.split('/');
  if (!isLocale(spoken)) return null;
  const pages = pageSchema.options.map((id: Page) =>
    addressOfAction({ type: 'open-page', page: id }, spoken, ''),
  );
  const things = libraryFor(spoken, { drafts: showDrafts }).map(({ href }) => href);
  return [...pages, ...things].includes(pathname) ? pathname : null;
}

/** What the user has in front, with what comes after the `?`: half of the map is there. */
const here = () => location.pathname + location.search;

const noSuchPage = (page: string): Problem => ({
  error: `There is no page "${page}" here. Use search_site to find the right address.`,
});

/** Everything an agent of the visitor can do here. See docs/architecture/agents.md. */
export function browserTools(site: () => Site): readonly BrowserTool[] {
  return [
    define({
      name: 'search_site',
      title: 'Search the site',
      description:
        'Finds what this site says: articles, places of the map, the career and the projects of Borja Paz, and how the site is made. Use it first for any question about him or his work.',
      input: z.object({ query: z.string().min(2).max(120).describe('A few words') }),
      output: z.object({
        results: z.array(sourceSchema.extend({ excerpt: z.string() })),
      }),
      isReadOnly: true,
      run: ({ query }) => {
        const found = search(query, libraryFor(site().locale, { drafts: showDrafts }));
        return found.length === 0
          ? { error: 'Nothing about that. Try fewer or more general words.' }
          : {
              results: found.slice(0, mostResults).map(({ title, text, href }) => ({
                title,
                excerpt: shortened(text),
                address: href,
              })),
            };
      },
    }),
    define({
      name: 'read_page',
      title: 'Read a page',
      description:
        'Reads the text of a page without opening it. Use it before you quote or summarise something, since a search only shows how it begins.',
      input: z.object({
        page: z
          .string()
          .max(200)
          .describe(
            `An address from a search, or ${pageNames}. How other agents connect is in connect`,
          ),
        from: z.int().min(0).default(0).describe('Where to go on, when the text came in parts'),
      }),
      output: z.object({ text: z.string(), goOnFrom: z.int().nullable() }),
      isReadOnly: true,
      run: async ({ page, from }, signal) => {
        const address = addressOf(page, site().locale);
        if (address === null) return noSuchPage(page);
        const response = await fetch(`${address}.md`, { signal });
        if (!response.ok)
          return { error: `The page did not load (${response.status}). Try again.` };
        const text = await response.text();
        const end = from + longestPiece;
        return { text: text.slice(from, end), goOnFrom: end < text.length ? end : null };
      },
    }),
    define({
      name: 'look_at_screen',
      title: 'Look at what the user has in front',
      description:
        'Tells which page or place the user is looking at and, on the 3D map, its hour, its weather and how many secrets they have found. Use it when they say "this" or "here", or before you change what they see.',
      input: z.object({}),
      output: z.object({
        title: z.string(),
        address: z.string(),
        language: localeSchema,
        theme: z.enum(['light', 'dark']),
        map: z
          .object({
            hour: z.string(),
            isNight: z.boolean(),
            weather: weatherIdSchema,
            secretsFound: z.number(),
          })
          .nullable(),
      }),
      isReadOnly: true,
      run: () => ({
        title: document.title,
        address: here(),
        language: site().locale,
        theme: currentTheme(),
        map: mapRemote.look(),
      }),
    }),
    define({
      name: 'open_page',
      title: 'Open a page',
      description:
        'Opens a page of this site in front of the user. Use it when they want to see or to read something themselves.',
      input: z.object({
        page: z.string().max(200).describe(`${pageNames}, or an address from a search`),
      }),
      output: doneSchema,
      run: async ({ page }) => {
        const address = addressOf(page, site().locale);
        if (address === null) return noSuchPage(page);
        await site().open(address);
        return { nowAt: address };
      },
    }),
    define({
      name: 'go_to_place',
      title: 'Go to a place',
      description:
        'Flies over the miniature Galicia in 3D to one of its places, and shows its card. Use it when the user wants to see where something happened, or names a place of the map.',
      input: z.object({ place: placeIdSchema.describe('One of the places of the map') }),
      output: doneSchema,
      run: async ({ place }) => {
        await site().act({ type: 'go-to-place', place });
        return { nowAt: here() };
      },
    }),
    define({
      name: 'start_tour',
      title: 'Start a tour',
      description:
        'Starts a guided route over the 3D map, which the user follows at their own pace. Use it when they want to be shown around or to follow a story through several places.',
      input: z.object({
        stops: z
          .array(placeIdSchema)
          .max(8)
          .default([])
          .describe('Two or more, in order. Leave it out for the guided visit of the whole map'),
      }),
      output: doneSchema,
      run: async ({ stops }) => {
        await site().act({ type: 'start-tour', stops });
        return { nowAt: here() };
      },
    }),
    define({
      name: 'follow_tour',
      title: 'Follow the tour',
      description:
        'Goes on to the next stop of the tour that the user is on, back to the one before, or out of it. Use it when they say "next", "again" or "that is enough".',
      input: z.object({ step: tourStepSchema.describe('Which way to go from this stop') }),
      output: doneSchema,
      run: async ({ step }) => {
        const before = here();
        await site().act({ type: 'follow-tour', step });
        return here() === before
          ? { error: 'There is no stop there. Use start_tour if they are not on a tour.' }
          : { nowAt: here() };
      },
    }),
    define({
      name: 'move_map',
      title: 'Move the map',
      description:
        'Moves the camera over the 3D map: nearer, farther, round, from above or back to the whole country. Use it when the user wants to see the same thing in another way. To go to a place, go_to_place is better.',
      input: z.object({ how: mapMoveSchema.describe('What the camera does') }),
      output: z.object({ moved: mapMoveSchema }),
      run: async ({ how }) => {
        await site().act({ type: 'move-map', how });
        return { moved: how };
      },
    }),
    define({
      name: 'show_on_map',
      title: 'Bring something out on the map',
      description:
        'Shows something that is not a place: a festival of the year as it looks on its day, something that the map hides, all the articles as buoys in the sea, or fireworks. Use it when the user asks for one of them. A secret is more fun if they find it, so offer a hint first.',
      input: z.object({
        what: z
          .enum(['festival', 'secret', 'articles', 'fireworks'])
          .describe('A festival or a secret also needs its name'),
        festival: festivalIdSchema.optional().describe('Only with festival'),
        secret: secretIdSchema.optional().describe('Only with secret'),
      }),
      output: doneSchema,
      run: async ({ what, festival, secret }) => {
        if (what === 'festival') {
          if (!festival) return { error: 'Say which festival.' };
          await site().act({ type: 'show-festival', festival });
        } else if (what === 'secret') {
          if (!secret) return { error: 'Say which secret.' };
          await site().act({ type: 'show-secret', secret });
        } else {
          await site().act({ type: what === 'articles' ? 'show-buoys' : 'celebrate' });
        }
        return { nowAt: here() };
      },
    }),
    define({
      name: 'change_display',
      title: 'Change the light, the sky or the language',
      description:
        'Changes between day and night, the hour and the weather of the 3D map, or the language of the site. Use it when the user finds it too bright or too dark, wants to see a sunset or a storm, or prefers to read in another language.',
      input: z.object({
        theme: z
          .enum(['light', 'dark'])
          .optional()
          .describe('Of the pages. On the map, day or night'),
        language: localeSchema.optional().describe('Spanish, Galician or English'),
        moment: momentSchema.optional().describe('Of the day, on the map'),
        weather: weatherIdSchema.optional().describe('Over the map'),
      }),
      output: z.object({ changed: z.array(z.string()) }),
      run: async ({ theme, language, moment = null, weather = null }) => {
        if (theme) await site().act({ type: 'set-theme', theme });
        if (language) await site().act({ type: 'set-language', language });
        if (moment || weather) await site().act({ type: 'set-sky', moment, weather });
        const changed = [theme, language, moment, weather].filter(
          (value) => typeof value === 'string',
        );
        return changed.length > 0 ? { changed } : { error: 'Say at least one thing to change.' };
      },
    }),
    define({
      name: 'ask_jen',
      title: 'Ask Jen',
      description:
        'Asks Jen, the magpie who lives here and has read everything, in a conversation that the user sees. Use it when they want to talk to her. To look something up, searching is faster.',
      input: z.object({
        question: z
          .string()
          .min(2)
          .max(maximumQuestionLength)
          .describe('As the user would say it, in their language'),
      }),
      output: z.object({ answer: z.string(), sources: z.array(sourceSchema) }),
      run: async ({ question }) => {
        const answer = await site().ask(question);
        return answer === null
          ? { error: 'She is still answering the last question. Wait a moment.' }
          : {
              answer: answer.text,
              sources: answer.citations.map(({ title, href }) => ({ title, address: href })),
            };
      },
    }),
  ];
}
