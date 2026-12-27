import { isDeepStrictEqual } from 'node:util';

import type { Agent } from '@mastra/core/agent';
import { runEvals } from '@mastra/core/evals';
import { RequestContext } from '@mastra/core/request-context';
import { z } from 'zod';

import { contentLibrary } from '../src/answer-question/adapters/content-library.ts';
import { messagesFor } from '../src/answer-question/adapters/jen-writer.ts';
import { gather } from '../src/answer-question/application/answer-question.ts';
import { draftSchema } from '../src/answer-question/domain/draft.ts';
import { jenScorers } from '../src/mastra/scorers/jen-scorers.ts';
import type { EvalQuestion } from './questions.ts';

const scoreSchema = z.record(z.string(), z.object({ score: z.number().nullish() }));

/** Each answer that is wrong, for who has to find out why. */
export type OnMiss = (question: string, scorers: readonly string[], answer: string) => void;

/** Asks her everything, the same way the server does. She passes with six out of seven right. */
export function runJenEvals(jen: Agent, questions: readonly EvalQuestion[], onMiss?: OnMiss) {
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
    scorers: [
      { scorer: jenScorers.rightAnswer, threshold: 6 / 7 },
      { scorer: jenScorers.mindsHerBusiness, threshold: 19 / 20 },
    ],
    concurrency: 4,
    onItemComplete({ item, targetResult, scorerResults }) {
      const scores = Object.entries(scoreSchema.safeParse(scorerResults).data ?? {});
      const missed = scores.filter(([, { score }]) => score === 0).map(([id]) => id);
      if (missed.length === 0) return;
      const asked = questions.find(
        (one) =>
          isDeepStrictEqual(one.expected, item.groundTruth) &&
          JSON.stringify(item.input).includes(one.question),
      );
      onMiss?.(asked?.question ?? '', missed, targetResult.text);
    },
  });
}
