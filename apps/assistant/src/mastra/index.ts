import { ConsoleLogger } from '@mastra/core/logger';
import { Mastra } from '@mastra/core/mastra';

import { readConfig } from '../shared/config.ts';
import { createJen, type JenModel } from './agents/jen.ts';
import { jenScorers } from './scorers/jen-scorers.ts';

const defaultModel = 'anthropic/claude-haiku-5-5';

export function createMastra(model: JenModel) {
  return new Mastra({
    agents: { jen: createJen(model) },
    scorers: jenScorers,
    // Questions are private, and anything below an error could write one down
    logger: new ConsoleLogger({ level: 'error' }),
  });
}

/** The instance that Studio opens and the server uses. */
export const mastra = createMastra(readConfig(process.env).JEN_MODEL ?? defaultModel);
