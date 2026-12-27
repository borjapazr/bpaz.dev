import { askRequestSchema } from '@bpaz/contracts';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { secureHeaders } from 'hono/secure-headers';

import type { AnswerQuestion } from '../answer-question/application/answer-question.ts';

interface Dependencies {
  readonly answerQuestion: AnswerQuestion;
  readonly model: string | null;
}

/** The only two doors of the assistant. Mastra has many more, and none of them is public. */
export function createApp({ answerQuestion, model }: Dependencies) {
  return new Hono()
    .use(secureHeaders())
    .get('/api/health', (context) => context.json({ status: 'ok', model }))
    .post('/api/ask', bodyLimit({ maxSize: 4096 }), async (context) => {
      const request = askRequestSchema.safeParse(await context.req.json().catch(() => null));
      if (!request.success) return context.json({ error: 'invalid-question' }, 400);
      // Caddy always writes this header itself. Without Caddy, everybody is the same visitor
      const visitor = context.req.header('x-visitor-address') ?? 'local';
      return context.json(await answerQuestion(request.data, visitor));
    });
}
