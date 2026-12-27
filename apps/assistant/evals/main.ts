import { mastra } from '../src/mastra/index.ts';
import { questions } from './questions.ts';
import { runJenEvals } from './run-jen-evals.ts';

const { verdict, scores, summary } = await runJenEvals(mastra.getAgent('jen'), questions);

console.table(scores);
console.log(`${summary.totalItems} questions: ${verdict}`);
process.exitCode = verdict === 'passed' ? 0 : 1;
