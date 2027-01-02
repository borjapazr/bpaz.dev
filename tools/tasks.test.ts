import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { expect, test } from 'vitest';

const root = path.join(import.meta.dirname, '..');
const tasks = readFileSync(path.join(root, 'mise.toml'), 'utf8');

test('a script of Blender that fails stops its task, and nothing is made with what was there before', () => {
  const calls = tasks.split('\n').filter((line) => line.includes('"$BLENDER" --'));
  expect(calls.length).toBeGreaterThan(0);
  // Without it Blender ends well, whatever happens inside
  expect(calls.filter((line) => !line.includes('--python-exit-code 1 --python '))).toEqual([]);
});

test('every task is in a document: what nobody can find, nobody runs', () => {
  const names = tasks
    .split(/^(?=\[tasks\.)/m)
    .slice(1)
    .filter((task) => !/^hide = true$/m.test(task))
    .flatMap(
      (task) => /^\[tasks\.(?:"([^"]+)"|([\w-]+))\]/.exec(task)?.slice(1).filter(Boolean) ?? [],
    );
  const guides = execFileSync(
    'git',
    ['ls-files', '-z', '*.md', ':!.agents', ':!docs/contributing/lessons.md'],
    {
      cwd: root,
      encoding: 'utf8',
    },
  )
    .split('\0')
    .filter(Boolean)
    .map((file) => readFileSync(path.join(root, file), 'utf8'))
    .join('\n');
  expect(names.length).toBeGreaterThan(15);
  expect(names.filter((name) => !new RegExp(`mise run ${name}(?![\\w:-])`).test(guides))).toEqual(
    [],
  );
});
