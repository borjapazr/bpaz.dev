import { RunAgentInputSchema } from '@ag-ui/core/schemas';
import { askRequestSchema } from '@bpaz/contracts';
import { type Context, Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { cors } from 'hono/cors';
import { secureHeaders } from 'hono/secure-headers';

import {
  type AnswerQuestion,
  wholeAnswer,
} from '../answer-question/application/answer-question.ts';
import type { Pace } from '../limit-usage/domain/pace.ts';
import { visitorOf } from '../limit-usage/domain/visitor.ts';
import { answerAgent } from './a2a.ts';
import { eventsOf, requestIn } from './ag-ui.ts';
import { discoveryDocuments } from './discovery.ts';
import { eventStream } from './event-stream.ts';

interface Dependencies {
  readonly answerQuestion: AnswerQuestion;
  readonly mcp: (request: Request) => Promise<Response>;
  readonly pace: Pace;
  readonly model: string | null;
}

const longestTalk = 16_384;

/** Caddy always writes this header itself. Without Caddy, everybody is the same visitor. */
const visitorIn = (context: Context) => visitorOf(context.req.header('x-visitor-address'));

/**
 * Every door of the assistant. Behind all of them is the same question with the same limits, and
 * none leads to anything that can be changed. Mastra has many more doors, and none is public.
 */
export function createApp({ answerQuestion, mcp, pace, model }: Dependencies) {
  const app = new Hono()
    .use(secureHeaders({ crossOriginResourcePolicy: 'cross-origin' }))
    .use(bodyLimit({ maxSize: longestTalk }))
    // An agent may live in the page of somebody else. There are no cookies here to protect
    .use(cors({ origin: '*', maxAge: 86_400 }))
    .get('/api/health', (context) => context.json({ status: 'ok', model }))
    // From here on, whatever they come for and whichever the door is, nobody calls more often than what is reasonable
    .use(async (context, next) => {
      const wait = pace.knock(visitorIn(context));
      if (wait === 0) return next();
      return context.json({ error: 'too-many-requests', retryAfter: wait }, 429, {
        'retry-after': String(wait),
        'cache-control': 'no-store',
      });
    })

    // One question, one answer. The simplest one
    .post('/api/ask', async (context) => {
      const request = askRequestSchema.safeParse(await context.req.json().catch(() => null));
      if (!request.success) return context.json({ error: 'invalid-question' }, 400);
      return context.json(await wholeAnswer(answerQuestion(request.data, visitorIn(context))));
    })

    // The website: the answer as it is written, with what she looks for and what she draws
    .post('/api/agent', async (context) => {
      const input = RunAgentInputSchema.safeParse(await context.req.json().catch(() => null));
      const request = input.success ? requestIn(input.data) : null;
      if (!input.success || !request) return context.json({ error: 'invalid-run' }, 400);
      return eventStream(eventsOf(answerQuestion(request, visitorIn(context)), input.data));
    })

    // Other agents and the applications where they live
    .all('/api/mcp', (context) => mcp(context.req.raw))
    .post('/api/a2a', async (context) => {
      const answer = await answerAgent(await context.req.text(), answerQuestion, {
        visitor: visitorIn(context),
        version: context.req.header('a2a-version'),
      });
      return Symbol.asyncIterator in answer ? eventStream(answer) : context.json(answer);
    });
  for (const { path, type, body } of discoveryDocuments) {
    app.get(path, (context) =>
      context.body(body, 200, { 'content-type': type, 'cache-control': 'public, max-age=3600' }),
    );
  }
  return app;
}
