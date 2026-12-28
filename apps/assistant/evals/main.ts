import { createMastra, mastra } from '../src/mastra/index.ts';
import { questions } from './questions.ts';
import { runJenEvals } from './run-jen-evals.ts';

/**
 * Asks her every question with a real model: the one of `.env`, or Claude Code on this computer
 * with `--claude`.
 */
const isLocal = process.argv.includes('--claude');
const { createClaudeCodeModel } = await import('../dev/claude-code.ts');
const { verdict, scores, summary, ...rest } = await runJenEvals(
  (isLocal ? createMastra(createClaudeCodeModel()) : mastra).getAgent('jen'),
  questions,
  (question, scorers, answer) => {
    console.log(`✗ ${scorers.join(', ')}: ${question}\n  ${answer}`);
  },
);

console.table(scores);
if (verdict !== 'passed') console.log(JSON.stringify(rest, null, 2));
console.log(`${summary.totalItems} questions: ${verdict}`);
process.exitCode = verdict === 'passed' ? 0 : 1;
