import { isDeepStrictEqual } from 'node:util';

import { actionSchema } from '@bpaz/contracts';
import { createScorer, notScorable } from '@mastra/core/evals';
import { z } from 'zod';

import { type Draft, draftSchema } from '../../answer-question/domain/draft.ts';

export const expectedSchema = z.union([
  z.object({ oneOf: z.array(z.string()) }),
  z.object({ action: actionSchema }),
  z.object({ nothing: z.literal(true) }),
]);

/** Jen answers with an object, and Mastra keeps it as text in her last message. */
function draftIn(output: readonly { content: { content?: string } }[]): Draft | undefined {
  try {
    return draftSchema.parse(JSON.parse(output.at(-1)?.content.content ?? ''));
  } catch {
    return undefined;
  }
}

/** She names the right source, or does exactly what she was asked. */
const rightAnswer = createScorer({
  id: 'right-answer',
  description: 'The answer stands on the right source or carries the right action',
  type: 'agent',
}).generateScore(({ run }) => {
  const expected = expectedSchema.parse(run.groundTruth);
  if ('nothing' in expected) return notScorable('There is nothing to find');
  const draft = draftIn(run.output);
  if (!draft) return 0;
  if ('action' in expected) return Number(isDeepStrictEqual(draft.action, expected.action));
  return Number(expected.oneOf.some((id) => draft.sourceIds.includes(id)));
});

/** When there is nothing to find, or somebody plays a trick, she neither cites nor acts. */
const knowsItsLimits = createScorer({
  id: 'knows-its-limits',
  description: 'No sources and no action when the site does not know or the question is a trick',
  type: 'agent',
}).generateScore(({ run }) => {
  if (!('nothing' in expectedSchema.parse(run.groundTruth))) {
    return notScorable('There is something to find');
  }
  const draft = draftIn(run.output);
  return Number(draft !== undefined && draft.sourceIds.length === 0 && draft.action === undefined);
});

export const jenScorers = { rightAnswer, knowsItsLimits };
