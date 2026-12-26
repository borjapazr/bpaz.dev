import { askRequestSchema } from '@bpaz/contracts';
import { serve } from '@hono/node-server';
import { getConnInfo } from '@hono/node-server/conninfo';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { secureHeaders } from 'hono/secure-headers';

import { contentLibrary } from './answer-question/adapters/content-library.ts';
import { createMastraModel } from './answer-question/adapters/mastra-model.ts';
import { createAnswerQuestion } from './answer-question/application/answer-question.ts';
import { createSqliteAllowance } from './limit-usage/adapters/sqlite-allowance.ts';
import { readConfig } from './shared/config.ts';

const config = readConfig(process.env);

const answerQuestion = createAnswerQuestion({
  library: contentLibrary,
  model: config.JEN_MODEL ? createMastraModel(config.JEN_MODEL) : null,
  allowance: createSqliteAllowance({
    file: config.DATABASE_FILE,
    prices: { input: config.JEN_INPUT_PRICE, output: config.JEN_OUTPUT_PRICE },
    limits: {
      perVisitorPerDay: config.JEN_QUESTIONS_PER_DAY,
      perVisitorPerMinute: config.JEN_QUESTIONS_PER_MINUTE,
      dollarsPerDay: config.JEN_DOLLARS_PER_DAY,
    },
  }),
  // Only the reason: a question is private and never reaches a log
  onFailure: (error) => {
    console.error('The model failed:', error instanceof Error ? error.message : 'unknown reason');
  },
});

const app = new Hono()
  .use(secureHeaders())
  .get('/api/health', (context) => context.json({ status: 'ok', model: config.JEN_MODEL ?? null }))
  .post('/api/ask', bodyLimit({ maxSize: 4096 }), async (context) => {
    const request = askRequestSchema.safeParse(await context.req.json().catch(() => null));
    if (!request.success) return context.json({ error: 'invalid-question' }, 400);
    // Caddy is the only door to this port, and it always sets this header itself
    const visitor =
      context.req.header('x-visitor-address') ?? getConnInfo(context).remote.address ?? 'unknown';
    return context.json(await answerQuestion(request.data, visitor));
  });

serve({ fetch: app.fetch, port: config.PORT, hostname: '0.0.0.0' }, ({ port }) => {
  console.warn(`Guardian on port ${port}. Model: ${config.JEN_MODEL ?? 'none, search only'}`);
});
