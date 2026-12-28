import {
  answerFromSearch,
  answerToOrder,
  isErrand,
  libraryFor,
  orderIn,
  siteTexts,
  turnedDown,
} from '@bpaz/content';
import { type Answer, answerSchema, type AskRequest } from '@bpaz/contracts';
import { z } from 'zod';

import { showDrafts } from '../shared/show-drafts.ts';

const patience = 30_000;

/** What the visitor sees while the answer comes. The last thing is always the whole answer. */
export type JenStep =
  | { readonly type: 'looking-for'; readonly words: string }
  /** Everything said so far, and not only what is new. */
  | { readonly type: 'text'; readonly text: string }
  | { readonly type: 'answer'; readonly answer: Answer };

/** The events of AG-UI that matter here. The rest go by. */
const eventSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('TOOL_CALL_ARGS'), delta: z.string() }),
  z.object({ type: z.literal('TEXT_MESSAGE_START') }),
  z.object({ type: z.literal('TEXT_MESSAGE_CONTENT'), delta: z.string() }),
  z.object({ type: z.literal('RUN_FINISHED'), result: answerSchema }),
]);
const lookupSchema = z.object({ query: z.string() });

/** `crypto.randomUUID` is only there on a safe page, and who works on this opens it from a phone without one. */
const newId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (byte) =>
    byte.toString(16).padStart(2, '0'),
  ).join('');

const message = (role: 'user' | 'assistant', content: string) => ({
  id: newId(),
  role,
  content,
});

/** The question as a run of AG-UI: what was said, and where the visitor is. */
function runOf({ question, locale, path, history = [] }: AskRequest) {
  return {
    threadId: newId(),
    runId: newId(),
    state: {},
    tools: [],
    forwardedProps: {},
    messages: [
      ...history.flatMap((turn) => [
        message('user', turn.question),
        message('assistant', turn.answer),
      ]),
      message('user', question),
    ],
    context: [
      { description: 'locale', value: locale },
      ...(path === undefined ? [] : [{ description: 'page', value: path }]),
    ],
  };
}

/** Each event of the stream comes in a line of its own, with an empty one after it. */
async function* linesOf(body: ReadableStream<Uint8Array<ArrayBuffer>>): AsyncGenerator<string> {
  // Not `for await`: Safari cannot walk a stream like that
  const reader = body.pipeThrough(new TextDecoderStream()).getReader();
  let rest = '';
  try {
    for (;;) {
      // eslint-disable-next-line no-await-in-loop
      const { done, value } = await reader.read();
      if (done) return;
      const lines = (rest + value).split('\n');
      rest = lines.pop() ?? '';
      yield* lines;
    }
  } finally {
    await reader.cancel();
  }
}

async function* askAssistant(request: AskRequest, leaving: AbortSignal): AsyncGenerator<JenStep> {
  const response = await fetch('/api/agent', {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'text/event-stream' },
    body: JSON.stringify(runOf(request)),
    signal: AbortSignal.any([leaving, AbortSignal.timeout(patience)]),
  });
  if (!response.ok || !response.body) throw new Error(`The assistant said ${response.status}`);
  let text = '';
  for await (const line of linesOf(response.body)) {
    if (!line.startsWith('data: ')) continue;
    const event = eventSchema.safeParse(JSON.parse(line.slice(6))).data;
    if (event?.type === 'TOOL_CALL_ARGS') {
      yield { type: 'looking-for', words: lookupSchema.parse(JSON.parse(event.delta)).query };
    } else if (event?.type === 'TEXT_MESSAGE_START') text = '';
    else if (event?.type === 'TEXT_MESSAGE_CONTENT') {
      text += event.delta;
      yield { type: 'text', text };
    } else if (event) yield { type: 'answer', answer: event.result };
  }
}

/**
 * A plain order is done here and now, and an errand is turned down. The rest is for the assistant and, if it is off, slow or out
 * of budget, Jen looks in her own notes.
 */
export async function* askJen(request: AskRequest, leaving: AbortSignal): AsyncGenerator<JenStep> {
  const { question, locale } = request;
  const action = orderIn(question);
  if (action) {
    const text = answerToOrder(action, locale);
    yield { type: 'answer', answer: { text, action, citations: [], source: 'search' } };
    return;
  }
  if (isErrand(question)) {
    yield { type: 'answer', answer: turnedDown(question, locale) };
    return;
  }
  try {
    for await (const step of askAssistant(request, leaving)) {
      yield step;
      if (step.type === 'answer') return;
    }
  } catch {
    // Not an error for the visitor: the search below always answers
  }
  const library = libraryFor(locale, { drafts: showDrafts });
  yield { type: 'answer', answer: answerFromSearch(question, library, siteTexts[locale].jen) };
}
