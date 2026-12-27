import { startServer } from './server.ts';
import { readConfig } from './shared/config.ts';

const config = readConfig(process.env);
startServer(config, config.JEN_MODEL ?? null);
