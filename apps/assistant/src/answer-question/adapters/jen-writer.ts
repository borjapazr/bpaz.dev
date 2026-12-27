import type { Findable } from '@bpaz/content';
import type { AskRequest } from '@bpaz/contracts';
import type { Agent } from '@mastra/core/agent';
import { RequestContext } from '@mastra/core/request-context';

import { searchResultSchema } from '../../mastra/tools/search-content.ts';
import type { Writer } from '../application/ports.ts';
import { draftSchema } from '../domain/draft.ts';

const patience = 15_000;
const longestSource = 1200;

export function promptFor(
  { question, locale, path }: AskRequest,
  sources: readonly Findable[],
): string {
  return JSON.stringify({
    question,
    languageOfTheSite: locale,
    page: path ?? null,
    sources: sources.map(({ id, title, text }) => ({
      id,
      title,
      text: text.slice(0, longestSource),
    })),
  });
}

export function createJenWriter(jen: Agent): Writer {
  return {
    async write(request, sources) {
      const response = await jen.generate(promptFor(request, sources), {
        structuredOutput: { schema: draftSchema },
        requestContext: new RequestContext([['locale', request.locale]]),
        abortSignal: AbortSignal.timeout(patience),
      });
      const { inputTokens = 0, outputTokens = 0 } = response.totalUsage;
      return {
        draft: draftSchema.parse(response.object),
        found: response.toolResults.flatMap(
          ({ payload }) => searchResultSchema.safeParse(payload.result).data?.sources ?? [],
        ),
        usage: { inputTokens, outputTokens },
      };
    },
  };
}
