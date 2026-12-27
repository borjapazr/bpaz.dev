import { serve } from '@hono/node-server';

import { contentLibrary } from './answer-question/adapters/content-library.ts';
import { createJenWriter } from './answer-question/adapters/jen-writer.ts';
import { createAnswerQuestion } from './answer-question/application/answer-question.ts';
import { createApp } from './http/app.ts';
import { createSqliteAllowance } from './limit-usage/adapters/sqlite-allowance.ts';
import { mastra } from './mastra/index.ts';
import { readConfig } from './shared/config.ts';

const config = readConfig(process.env);

const allowance = createSqliteAllowance({
  file: config.DATABASE_FILE,
  prices: { input: config.JEN_INPUT_PRICE, output: config.JEN_OUTPUT_PRICE },
  limits: {
    perVisitorPerDay: config.JEN_QUESTIONS_PER_DAY,
    perVisitorPerMinute: config.JEN_QUESTIONS_PER_MINUTE,
    dollarsPerDay: config.JEN_DOLLARS_PER_DAY,
  },
});

const answerQuestion = createAnswerQuestion({
  library: contentLibrary,
  writer: config.JEN_MODEL ? createJenWriter(mastra.getAgent('jen')) : null,
  allowance,
  // Only the reason: a question is private and never reaches a log
  onFailure: (error) => {
    console.error('The model failed:', error instanceof Error ? error.message : 'unknown reason');
  },
});

const app = createApp({ answerQuestion, model: config.JEN_MODEL ?? null });

const server = serve({ fetch: app.fetch, port: config.PORT }, ({ port }) => {
  console.warn(`Assistant on port ${port}. Model: ${config.JEN_MODEL ?? 'none, search only'}`);
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    server.close(() => {
      allowance.close();
    });
  });
}
