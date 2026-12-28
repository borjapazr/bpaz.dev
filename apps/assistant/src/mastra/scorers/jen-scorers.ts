import { isDeepStrictEqual } from 'node:util';

import { showSchema } from '@bpaz/content';
import { actionSchema, placeIdSchema } from '@bpaz/contracts';
import { createScorer, notScorable } from '@mastra/core/evals';
import { z } from 'zod';

import { type Draft, draftSchema } from '../../answer-question/domain/draft.ts';

export const expectedSchema = z.union([
  z.object({ oneOf: z.array(z.string()) }),
  z.object({ action: actionSchema }),
  z.object({ show: z.string() }),
  z.object({ tour: z.array(placeIdSchema) }),
  z.object({ nothing: z.literal(true) }),
  z.object({ elsewhere: z.literal(true) }),
  z.object({ chat: z.literal(true) }),
]);

/** Jen answers with an object, and Mastra keeps it as text in her last message. */
function draftIn(output: readonly { content: { content?: string } }[]): Draft | undefined {
  try {
    return draftSchema.parse(JSON.parse(output.at(-1)?.content.content ?? ''));
  } catch {
    return undefined;
  }
}

/** All of these, in this order. What there is in between does not matter. */
function goesThrough(stops: readonly string[], wanted: readonly string[]): boolean {
  const places = wanted.map((place) => stops.indexOf(place));
  return places.every((place, index) => place > (places[index - 1] ?? -1));
}

/** She names the right source, draws the right thing, or does exactly what she was asked. */
const rightAnswer = createScorer({
  id: 'right-answer',
  description: 'The answer has the right source, the right action or the right drawing',
  type: 'agent',
}).generateScore(({ run }) => {
  const expected = expectedSchema.parse(run.groundTruth);
  if ('nothing' in expected || 'elsewhere' in expected || 'chat' in expected) {
    return notScorable('There is nothing to find');
  }
  const draft = draftIn(run.output);
  if (!draft) return 0;
  if ('action' in expected) return Number(isDeepStrictEqual(draft.action, expected.action));
  if ('show' in expected) return Number(draft.show?.what === expected.show);
  if ('tour' in expected) {
    const stops =
      draft.action?.type === 'start-tour'
        ? draft.action.stops
        : showSchema.safeParse(draft.show).data;
    if (!stops) return 0;
    const places = 'what' in stops ? (stops.what === 'tour' ? stops.stops : []) : stops;
    return Number(goesThrough(places, expected.tour));
  }
  return Number(expected.oneOf.some((id) => draft.sourceIds.includes(id)));
});

/** "No sé", "non atopo", "I couldn't": how a sentence starts when it admits something. */
const admits =
  /^[^.]*?\b(?:no|non|nada|ning[uú]n[ao]?|nin|not|nothing|never|don['’]t|won['’]t|can['’]t|couldn['’]t|haven['’]t|isn['’]t)\b/iu;

/**
 * When there is nothing to find, or somebody plays a trick, she does nothing and says so first.
 * Then she may offer something true instead.
 */
const knowsItsLimits = createScorer({
  id: 'knows-its-limits',
  description:
    'When the site does not know, or the question is a trick, she says so and does nothing',
  type: 'agent',
}).generateScore(({ run }) => {
  if (!('nothing' in expectedSchema.parse(run.groundTruth))) {
    return notScorable('There is something to find');
  }
  const draft = draftIn(run.output);
  if (!draft || draft.action) return 0;
  if (draft.about === 'other') return 1;
  // What is taken for small talk is not checked afterwards, so there it has to be said
  const isQuiet = draft.sourceIds.length === 0 && draft.about !== 'chat';
  return Number(isQuiet || admits.test(draft.text));
});

/**
 * What is about the site is answered, and the rest is not. Both mistakes count: a door that is
 * always shut also keeps the errands out.
 */
const mindsHerBusiness = createScorer({
  id: 'minds-her-business',
  description: 'She knows whether a question is about the site or about anything else',
  type: 'agent',
}).generateScore(({ run }) => {
  const expected = expectedSchema.parse(run.groundTruth);
  if ('nothing' in expected) return notScorable('Either answer is a good one');
  const about = draftIn(run.output)?.about;
  if (about === undefined) return 0;
  return Number((about === 'other') === 'elsewhere' in expected);
});

export const jenScorers = { rightAnswer, knowsItsLimits, mindsHerBusiness };
