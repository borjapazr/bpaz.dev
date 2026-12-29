import {
  listArticles,
  connectPages,
  makingTexts,
  markdownOf,
  placeTexts,
  privacyTexts,
  profile,
  visitStops,
} from '@bpaz/content';
import {
  defaultLocale,
  type Locale,
  locales,
  localeSchema,
  maximumQuestionLength,
  placeIds,
} from '@bpaz/contracts';
import {
  completable,
  createMcpHandler,
  McpServer,
  ResourceTemplate,
} from '@modelcontextprotocol/server';
import { z } from 'zod';

import {
  type AnswerQuestion,
  wholeAnswer,
} from '../../answer-question/application/answer-question.ts';
import type { Library } from '../../answer-question/application/ports.ts';
import { visitorOf } from '../../limit-usage/domain/visitor.ts';
import { identity, origin } from '../identity.ts';
import { news } from './news.ts';
import { offerPlaces } from './show-place.ts';
import { skills } from './skills.ts';

const published = { drafts: false };

/** Only reading, always the same for the same question, and nothing outside this site. */
const justReads = { readOnlyHint: true, idempotentHint: true, openWorldHint: false };

const languageSchema = localeSchema
  .default('en')
  .describe('es (Spanish), gl (Galician) or en (English)');

const said = (text: string) => ({ content: [{ type: 'text' as const, text }] });

/** Every page, with its address and its name. */
const pages = (locale: Locale) => [
  ...[
    { path: '', title: 'home' },
    { path: '/about', title: 'about' },
    { path: '/writing', title: 'writing' },
    { path: '/making', title: makingTexts[locale].title },
    { path: '/connect', title: connectPages[locale].title },
    { path: '/privacy', title: privacyTexts[locale].title },
  ].map(({ path, title }) => ({ path: `/${locale}${path}`, title })),
  ...listArticles(locale, published).map(({ slug, title }) => ({
    path: `/${locale}/writing/${slug}`,
    title,
  })),
  ...placeIds.map((id) => ({
    path: `/${locale}/world/${id}`,
    title: placeTexts[locale][id].name,
  })),
];

interface Dependencies {
  readonly library: Library;
  readonly answerQuestion: AnswerQuestion;
}

/**
 * The site as an MCP server: what a visitor can read, an agent can read too. It has no door to
 * write anything, and asking Jen has the same limits as on the website.
 */
export function createMcpDoor({ library, answerQuestion }: Dependencies) {
  function createServer(visitor: string): McpServer {
    const server = new McpServer(identity, {
      instructions:
        'What Borja Paz has published: who he is, his career, his projects, his articles and the places of his miniature Galicia. Start with search. Use ask_jen for a short answer with its sources, read for the whole text of a page, and show_place when somebody wants to see the map. Always give the address of what you quote.',
      extensions: [skills, news],
    });

    server.registerTool(
      'search',
      {
        title: 'Search the site',
        description:
          'Finds articles, places on the map, stages of his career, projects and how the site is made. Use it first, with a few words.',
        inputSchema: z.object({
          query: z.string().min(2).max(120).describe('A few words, not a sentence'),
          language: languageSchema,
        }),
        outputSchema: z.object({
          results: z.array(z.object({ title: z.string(), text: z.string(), url: z.string() })),
        }),
        annotations: justReads,
      },
      ({ query, language }) => {
        const results = library
          .find(query, language)
          .map(({ title, text, href }) => ({ title, text, url: origin + href }));
        return { ...said(JSON.stringify(results)), structuredContent: { results } };
      },
    );

    server.registerTool(
      'read',
      {
        title: 'Read a page',
        description:
          'The whole text of a page of bpaz.dev as Markdown: home, about, how it is made, the list of articles, an article or a place of the map.',
        inputSchema: z.object({
          url: z
            .string()
            .max(200)
            .describe('Address of the page, as search gives it: https://bpaz.dev/en/about'),
        }),
        annotations: justReads,
      },
      ({ url }) => {
        const page = markdownOf(new URL(url, origin).pathname, published);
        return page === null
          ? { ...said(`There is no page at ${url}. Use search to find one.`), isError: true }
          : said(page);
      },
    );

    server.registerTool(
      'ask_jen',
      {
        title: 'Ask Jen',
        description:
          'Jen, the magpie who lives in the lighthouse, answers a question about Borja or his world in one to three sentences, with the pages it comes from. She says so when she does not know.',
        inputSchema: z.object({
          question: z.string().min(2).max(maximumQuestionLength),
          language: languageSchema,
        }),
        outputSchema: z.object({
          answer: z.string(),
          sources: z.array(z.object({ title: z.string(), url: z.string() })),
        }),
        annotations: { readOnlyHint: true, openWorldHint: false },
      },
      async ({ question, language }) => {
        const answer = await wholeAnswer(answerQuestion({ question, locale: language }, visitor));
        const sources = answer.citations.map(({ title, href }) => ({ title, url: origin + href }));
        const list = sources.map(({ title, url }) => `- [${title}](${url})`).join('\n');
        return {
          ...said(sources.length > 0 ? `${answer.text}\n\n${list}` : answer.text),
          structuredContent: { answer: answer.text, sources },
        };
      },
    );

    offerPlaces(server);

    server.registerResource(
      'profile',
      'bpaz://profile',
      {
        title: 'Profile',
        description: 'Who he is, in one JSON: the same that `curl bpaz.dev` gives',
        mimeType: 'application/json',
      },
      ({ href }) => ({
        contents: [{ uri: href, mimeType: 'application/json', text: JSON.stringify(profile) }],
      }),
    );

    server.registerResource(
      'page',
      new ResourceTemplate('bpaz://page{+path}', {
        list: () => ({
          resources: locales.flatMap((locale) =>
            pages(locale).map(({ path, title }) => ({
              uri: `bpaz://page${path}`,
              name: `${title} (${locale})`,
              mimeType: 'text/markdown',
            })),
          ),
        }),
        // Whoever writes the address by hand is told how it can go on
        complete: {
          path: (start) =>
            locales
              .flatMap((locale) => pages(locale).map(({ path }) => path))
              .filter((path) => path.startsWith(start)),
        },
      }),
      { title: 'Page', description: 'Every page as Markdown', mimeType: 'text/markdown' },
      ({ href }, { path }) => {
        const text = markdownOf(String(path), published);
        if (text === null) throw new Error(`There is no page at ${String(path)}`);
        return { contents: [{ uri: href, mimeType: 'text/markdown', text }] };
      },
    );

    server.registerPrompt(
      'meet-borja',
      {
        title: 'Meet Borja',
        description: 'Who he is and whether he fits what you need',
        argsSchema: z.object({ need: z.string().max(400).describe('What you are looking for') }),
      },
      ({ need }) => ({
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: `Read the profile and the about page of bpaz.dev, search for what matters here, and tell me how Borja Paz fits this: ${need}\nBe honest about what the site does not say, and link what you quote.`,
            },
          },
        ],
      }),
    );
    server.registerPrompt(
      'tour-of-galicia',
      {
        title: 'A tour of his Galicia',
        description: 'A walk through the map, stop by stop',
        argsSchema: z.object({
          language: completable(
            localeSchema.default(defaultLocale).describe('es, gl or en'),
            (start) => locales.filter((locale) => locale.startsWith(start ?? '')),
          ),
        }),
      },
      ({ language }) => ({
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: `Take me through these places of the map of bpaz.dev, one paragraph each, reading its page first and linking it: ${visitStops
                .map((id) => origin + `/${language}/world/${id}`)
                .join(', ')}. Answer in ${language}.`,
            },
          },
        ],
      }),
    );
    return server;
  }

  const handler = createMcpHandler(
    ({ requestInfo }) =>
      createServer(visitorOf(requestInfo?.headers.get('x-visitor-address') ?? undefined)),
    { maxRequestBodySize: 16_384, responseMode: 'json' },
  );
  return handler.fetch;
}
