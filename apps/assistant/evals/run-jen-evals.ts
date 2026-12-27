import type { Agent } from '@mastra/core/agent';
import { runEvals } from '@mastra/core/evals';
import { RequestContext } from '@mastra/core/request-context';

import { contentLibrary } from '../src/answer-question/adapters/content-library.ts';
import { messagesFor } from '../src/answer-question/adapters/jen-writer.ts';
import { gather } from '../src/answer-question/application/answer-question.ts';
import { draftSchema } from '../src/answer-question/domain/draft.ts';
import { jenScorers } from '../src/mastra/scorers/jen-scorers.ts';
import type { EvalQuestion } from './questions.ts';

/** Asks her everything, the same way the server does. She passes with six out of seven right. */
export function runJenEvals(jen: Agent, questions: readonly EvalQuestion[]) {
  return runEvals({
    target: jen,
    data: questions.map(({ question, locale, expected, path, history }) => ({
      input: messagesFor(
        { question, locale, path, history },
        gather({ question, locale, path, history }, contentLibrary),
      ),
      groundTruth: expected,
      requestContext: new RequestContext([['locale', locale]]),
    })),
    targetOptions: { structuredOutput: { schema: draftSchema } },
    gates: [jenScorers.knowsItsLimits],
    scorers: [{ scorer: jenScorers.rightAnswer, threshold: 6 / 7 }],
    concurrency: 4,
  });
}
