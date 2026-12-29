import { serve } from '@hono/node-server';

import { contentLibrary } from './answer-question/adapters/content-library.ts';
import { createJenWriter } from './answer-question/adapters/jen-writer.ts';
import { createAnswerQuestion } from './answer-question/application/answer-question.ts';
import { createApp } from './http/app.ts';
import { createMcpDoor } from './http/mcp/door.ts';
import { createSqliteAllowance } from './limit-usage/adapters/sqlite-allowance.ts';
import { createPace } from './limit-usage/domain/pace.ts';
import type { JenModel } from './mastra/agents/jen.ts';
import { createMastra } from './mastra/index.ts';
import type { Config } from './shared/config.ts';

function nameOf(model: JenModel | null): string | null {
  if (model === null || typeof model === 'string') return model;
  return 'modelId' in model ? model.modelId : 'another model';
}

/** Puts everything together and opens the doors. Without a model, Jen only searches. */
export function startServer(config: Config, model: JenModel | null): void {
  const name = nameOf(model);
  const allowance = createSqliteAllowance({
    file: config.DATABASE_FILE,
    prices: { input: config.JEN_INPUT_PRICE, output: config.JEN_OUTPUT_PRICE },
    limits: {
      perVisitorPerDay: config.JEN_QUESTIONS_PER_DAY,
      perVisitorPerMinute: config.JEN_QUESTIONS_PER_MINUTE,
      dollarsPerDay: config.JEN_DOLLARS_PER_DAY,
      atOnce: config.JEN_QUESTIONS_AT_ONCE,
    },
  });
  const answerQuestion = createAnswerQuestion({
    library: contentLibrary,
    writer: model ? createJenWriter(createMastra(model).getAgent('jen')) : null,
    allowance,
    // Only the reason: a question is private and never reaches a log
    onFailure: (error) => {
      console.error('The model failed:', error instanceof Error ? error.message : 'no reason');
    },
  });
  const mcp = createMcpDoor({ library: contentLibrary, answerQuestion });
  const pace = createPace({
    perVisitor: config.CALLS_PER_MINUTE,
    everybody: config.CALLS_PER_MINUTE_OF_EVERYBODY,
  });
  const app = createApp({ answerQuestion, mcp, pace, model: name });
  const server = serve({ fetch: app.fetch, port: config.PORT }, ({ port }) => {
    console.warn(`Assistant on port ${port}. Model: ${name ?? 'none, search only'}`);
  });
  for (const signal of ['SIGINT', 'SIGTERM'] as const) {
    process.once(signal, () => {
      server.close(() => {
        allowance.close();
      });
    });
  }
}
