import { type Findable, languageOf } from '@bpaz/content';
import type { AskRequest, Locale } from '@bpaz/contracts';
import type { Agent } from '@mastra/core/agent';
import { RequestContext } from '@mastra/core/request-context';

import { searchInputSchema, searchResultSchema } from '../../mastra/tools/search-content.ts';
import type { Material, Writer } from '../application/ports.ts';
import { draftSchema, unfinishedDraftSchema } from '../domain/draft.ts';

const patience = 25_000;
const longestSource = 1200;

const languages: Readonly<Record<Locale, string>> = {
  es: 'Spanish from Spain',
  gl: 'Galician',
  en: 'English',
};

const shown = ({ id, title, text }: Findable) => ({
  id,
  title,
  text: text.slice(0, longestSource),
});

/** The talk so far as a talk, and the last question with everything needed to answer it. */
export function messagesFor(
  { question, locale, path, history = [] }: AskRequest,
  { sources, here }: Material,
) {
  return [
    ...history.flatMap((turn) => [
      { role: 'user' as const, content: turn.question },
      { role: 'assistant' as const, content: turn.answer },
    ]),
    {
      role: 'user' as const,
      content: JSON.stringify({
        page: path ?? null,
        here: here && shown(here),
        sources: sources.map(shown),
        // At the end, next to what she is going to write
        question,
        answerIn: languages[languageOf(question, locale)],
      }),
    },
  ];
}

export function createJenWriter(jen: Agent): Writer {
  return {
    async *write(request, material) {
      const output = await jen.stream(messagesFor(request, material), {
        structuredOutput: { schema: draftSchema },
        requestContext: new RequestContext([['locale', request.locale]]),
        abortSignal: AbortSignal.timeout(patience),
      });
      for await (const chunk of output.fullStream) {
        if (chunk.type === 'tool-call') {
          const input = searchInputSchema.safeParse(chunk.payload.args);
          if (input.success) yield { type: 'looking-for', words: input.data.query };
        } else if (chunk.type === 'tool-result') {
          const result = searchResultSchema.safeParse(chunk.payload.result);
          if (result.success) yield { type: 'found', sources: result.data.sources };
        } else if (chunk.type === 'object') {
          const draft = unfinishedDraftSchema.safeParse(chunk.object);
          if (draft.success) yield { type: 'writing', draft: draft.data };
        } else if (chunk.type === 'error') throw chunk.payload.error;
      }
      const { inputTokens = 0, outputTokens = 0 } = await output.totalUsage;
      yield {
        type: 'written',
        draft: draftSchema.parse(await output.object),
        usage: { inputTokens, outputTokens },
      };
    },
  };
}
