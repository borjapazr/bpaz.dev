import { type Event, EventType } from '@ag-ui/core';
import { type AskRequest, askRequestSchema, defaultLocale, rememberedTurns } from '@bpaz/contracts';

import type { Progress } from '../answer-question/application/answer-question.ts';

/**
 * Jen through AG-UI, the protocol between an agent and what is on the screen. The website uses it,
 * and so can any other client that speaks it. See https://docs.ag-ui.com.
 */

/** How https://a2ui.org surfaces travel inside AG-UI. */
const surfaceActivity = 'a2ui-surface';

/** What is used of a `RunAgentInput`. The rest is for agents that do other things. */
interface Run {
  readonly threadId: string;
  readonly runId: string;
}
interface Talk {
  readonly messages: readonly { readonly role: string; readonly content?: unknown }[];
  readonly context: readonly { readonly description: string; readonly value: string }[];
}

const textOf = (content: unknown): string => {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return '';
  return content
    .map((part: unknown) =>
      typeof part === 'object' && part !== null && 'text' in part ? String(part.text) : '',
    )
    .join('');
};

/** The last message is the question, and the ones before are the talk. Null if it makes no sense. */
export function requestIn({ messages, context }: Talk): AskRequest | null {
  const said = messages
    .filter(({ role }) => role === 'user' || role === 'assistant')
    .map(({ role, content }) => ({ role, text: textOf(content) }));
  const question = said.pop();
  if (question?.role !== 'user') return null;
  const history = said.flatMap((message, index) => {
    const before = said[index - 1];
    return message.role === 'assistant' && before?.role === 'user'
      ? [{ question: before.text, answer: message.text }]
      : [];
  });
  const about = (what: string) => context.find(({ description }) => description === what)?.value;
  return (
    askRequestSchema.safeParse({
      question: question.text,
      locale: about('locale') ?? defaultLocale,
      path: about('page'),
      history: history.slice(-rememberedTurns),
    }).data ?? null
  );
}

export async function* eventsOf(
  progress: AsyncIterable<Progress>,
  { threadId, runId }: Run,
): AsyncGenerator<Event> {
  yield { type: EventType.RUN_STARTED, threadId, runId };
  let messageId: string | null = null;
  let said = '';
  let lookups = 0;
  for await (const step of progress) {
    if (step.type === 'looking-for') {
      lookups++;
      const toolCallId = `${runId}-${lookups}`;
      const delta = JSON.stringify({ query: step.words });
      yield { type: EventType.TOOL_CALL_START, toolCallId, toolCallName: 'search-content' };
      yield { type: EventType.TOOL_CALL_ARGS, toolCallId, delta };
      yield { type: EventType.TOOL_CALL_END, toolCallId };
      continue;
    }
    // If what was being said turns out to be wrong, the good answer is another message
    if (messageId && step.type === 'answer' && !step.answer.text.startsWith(said)) {
      yield { type: EventType.TEXT_MESSAGE_END, messageId };
      messageId = null;
      said = '';
    }
    if (!messageId) {
      messageId = crypto.randomUUID();
      yield { type: EventType.TEXT_MESSAGE_START, messageId, role: 'assistant' };
    }
    const delta = step.type === 'text' ? step.delta : step.answer.text.slice(said.length);
    if (delta !== '') yield { type: EventType.TEXT_MESSAGE_CONTENT, messageId, delta };
    said += delta;
    if (step.type === 'text') continue;

    yield { type: EventType.TEXT_MESSAGE_END, messageId };
    const { surface } = step.answer;
    if (surface) {
      yield {
        type: EventType.ACTIVITY_SNAPSHOT,
        messageId: surface.createSurface.surfaceId,
        activityType: surfaceActivity,
        content: { a2ui_operations: [surface] },
      };
    }
    yield {
      type: EventType.RUN_FINISHED,
      threadId,
      runId,
      outcome: { type: 'success' },
      // The whole answer, with its sources and what to do. The website reads it from here
      result: step.answer,
    };
  }
}

export function eventStream(events: AsyncIterable<Event>): Response {
  const encoder = new TextEncoder();
  async function* lines() {
    for await (const event of events) yield encoder.encode(`data: ${JSON.stringify(event)}\n\n`);
  }
  return new Response(ReadableStream.from(lines()), {
    headers: {
      'content-type': 'text/event-stream; charset=utf-8',
      // Her words go one by one, and whoever is in the middle has to let them go as they come: with nothing kept,
      // nothing packed and no waiting until the end
      'cache-control': 'no-store, no-transform',
      'x-accel-buffering': 'no',
    },
  });
}
