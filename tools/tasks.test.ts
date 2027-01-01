import { readFileSync } from 'node:fs';

import { expect, test } from 'vitest';

const tasks = readFileSync(new URL('../mise.toml', import.meta.url), 'utf8');

test('a script of Blender that fails stops its task, and nothing is made with what was there before', () => {
  const calls = tasks.split('\n').filter((line) => line.includes('"$BLENDER" --'));
  expect(calls.length).toBeGreaterThan(0);
  // Without it Blender ends well, whatever happens inside
  expect(calls.filter((line) => !line.includes('--python-exit-code 1 --python '))).toEqual([]);
});
