/**
 * Stops private data from reaching the repository.
 *
 * Generic patterns live here. The ones that are private by themselves, such as an address,
 * live outside: in `.private-patterns` on each computer and in the PRIVATE_PATTERNS secret in CI.
 *
 * It also reads the words that are inside of models, pictures and sounds. What is seen or heard in them it
 * cannot know: that is why it names each new one before it is committed.
 *
 * Usage: node tools/guard/private-data.ts --all | <files...>
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';

import { isBinary, wordsInside } from './words-inside.ts';

interface Rule {
  readonly name: string;
  readonly pattern: RegExp;
}

const generic: readonly Rule[] = [
  { name: 'Anthropic key', pattern: /sk-ant-[\w-]{16,}/ },
  { name: 'OpenAI-style key', pattern: /\bsk-(?:proj-|or-v1-)?[A-Za-z0-9]{24,}/ },
  { name: 'GitHub token', pattern: /\b(?:ghp|gho|ghs|ghu|github_pat)_\w{20,}/ },
  { name: 'Google key', pattern: /\bAIza[\w-]{30,}/ },
  { name: 'AWS key', pattern: /\bAKIA[0-9A-Z]{16}\b/ },
  { name: 'private key', pattern: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
  { name: 'internal package server', pattern: /\bjfrog\.io\b/i },
  { name: 'home folder path', pattern: /\/Users\/(?!\*|\$|you\b|<)[a-z][\w.-]+\//i },
];

const vendored = /^(?:\.agents\/|pnpm-lock\.yaml$)/;
const itself = 'tools/guard/private-data.ts';

function personalRules(): Rule[] {
  const text =
    process.env['PRIVATE_PATTERNS'] ??
    (existsSync('.private-patterns') ? readFileSync('.private-patterns', 'utf8') : '');
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '' && !line.startsWith('#'))
    .map((line, index) => ({
      name: `personal pattern ${index + 1}`,
      pattern: new RegExp(line, 'i'),
    }));
}

function trackedFiles(): string[] {
  const output = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard'], {
    encoding: 'utf8',
  });
  return output.split('\n').filter(Boolean);
}

/** The ones that are going to be in the repository for the first time. */
function newBinaries(staged: readonly string[]): string[] {
  const binaries = staged.filter((file) => isBinary(file));
  if (binaries.length === 0) return [];
  const added = execFileSync(
    'git',
    ['diff', '--cached', '--name-only', '--no-renames', '--diff-filter=A', '-z'],
    { encoding: 'utf8' },
  ).split('\0');
  return binaries.filter((file) => added.includes(file));
}

const given = process.argv.slice(2);
const files = given.includes('--all') ? trackedFiles() : given;
const rules = [...generic, ...personalRules()];
const problems: string[] = [];

for (const file of files) {
  if (file === itself || vendored.test(file)) continue;
  if (!existsSync(file) || !statSync(file).isFile()) continue;
  const content = readFileSync(file);
  const isText = !isBinary(file);
  const lines = isText ? content.toString('utf8').split('\n') : wordsInside(file, content);
  for (const [index, line] of lines.entries()) {
    for (const rule of rules) {
      // The value is never printed: a log is one more place where it could leak
      if (rule.pattern.test(line))
        problems.push(`${file}${isText ? `:${index + 1}` : ', inside'}  ${rule.name}`);
    }
  }
}

if (problems.length > 0) {
  console.error(`Private data found. Nothing was committed:\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
const arrived = newBinaries(given);
if (arrived.length > 0) {
  console.warn(
    `New, and not text. Once it is pushed it is public for ever: open each one and look at what is seen in it\n  ${arrived.join('\n  ')}`,
  );
}
if (personalRules().length === 0 && !process.env['CI']) {
  console.warn('No .private-patterns file: only the generic patterns were checked.');
}
