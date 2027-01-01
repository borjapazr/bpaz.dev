import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';

import { expect, test } from 'vitest';

const root = path.join(import.meta.dirname, '..');
const read = (file: string) => readFileSync(path.join(root, file), 'utf8');
const tracked = execFileSync(
  'git',
  ['ls-files', '-z', 'apps', 'art', 'infra', 'packages', 'tools'],
  {
    cwd: root,
    encoding: 'utf8',
  },
).split('\0');

/** The ones that nobody has to write: who gives each of them. */
const given: ReadonlySet<string> = new Set([
  // GitHub, in each of its machines
  'CI',
  // A secret of the repository. On a computer it is a file, `.private-patterns`
  'PRIVATE_PATTERNS',
  // `tools/preview` tells them to `infra/start.mjs`. In the image everything is where it says by itself
  'ASSISTANT_FILE',
  'ASSISTANT_PORT',
  'WEB_FILE',
  // `infra/start.mjs`, to each one of the two that it starts
  'HOST',
]);

/** How each kind of file asks for a variable. */
const asked: readonly (readonly [files: RegExp, variable: RegExp])[] = [
  [/(?<!\.test)\.(?:ts|tsx|mjs)$/, /\bprocess\.env(?:\.|\[')([A-Z][A-Z\d_]+)/g],
  [/^infra\/start\.mjs$/, /\benv\.([A-Z][A-Z\d_]+)/g],
  [/^apps\/assistant\/src\/shared\/config\.ts$/, /^ {2}([A-Z][A-Z\d_]+): /gm],
  [/\.py$/, /\bos\.environ(?:\.get\(|\[)["']([A-Z][A-Z\d_]+)/g],
  [/^infra\/compose\.yaml$/, /\$\{([A-Z][A-Z\d_]+)/g],
];

const wanted = new Set(
  tracked.flatMap((file) =>
    asked
      .filter(([files]) => files.test(file))
      .flatMap(([, variable]) =>
        Array.from(read(file).matchAll(variable), ([, name = '']) => name),
      ),
  ),
);
// The ones that the tasks of mise need, and not the ones that it switches off
for (const [, name = ''] of read('mise.toml').matchAll(/^([A-Z][A-Z\d_]+) = \{ default/gm)) {
  wanted.add(name);
}

test('every variable that is asked for is in an example, or somebody gives it', () => {
  const examples = tracked.concat('.env.example').filter((file) => file.endsWith('.env.example'));
  const written = new Set(
    examples.flatMap((file) =>
      Array.from(read(file).matchAll(/^(?:# )?([A-Z][A-Z\d_]+)=/gm), ([, name = '']) => name),
    ),
  );
  expect(wanted.size).toBeGreaterThan(15);
  expect([...wanted].filter((name) => !written.has(name) && !given.has(name))).toEqual([]);
  // And an example does not explain what nobody asks for any more
  expect([...written].filter((name) => !wanted.has(name) && !name.endsWith('_API_KEY'))).toEqual(
    [],
  );
});
