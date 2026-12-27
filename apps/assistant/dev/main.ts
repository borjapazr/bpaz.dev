import { startServer } from '../src/server.ts';
import { readConfig } from '../src/shared/config.ts';
import { createClaudeCodeModel } from './claude-code.ts';

/** The same server, with Claude Code on this computer as the model. See `claude-code.ts`. */
startServer(
  // On your own computer the only limit is your patience
  { ...readConfig(process.env), JEN_QUESTIONS_PER_DAY: 1000, JEN_QUESTIONS_PER_MINUTE: 60 },
  createClaudeCodeModel(),
);
