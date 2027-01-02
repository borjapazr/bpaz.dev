import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { expect, test } from 'vitest';

const root = path.join(import.meta.dirname, '..');
const files = execFileSync('git', ['ls-files', '-z', '--', '.', ':!.agents', ':!*.lock'], {
  cwd: root,
  encoding: 'utf8',
})
  .split('\0')
  .filter((file) => /\.(?:ts|tsx|mjs|py|sh|toml|ya?ml|css|md|example)$|file$/i.test(file))
  .filter((file) => existsSync(path.join(root, file)));
const read = (file: string) => readFileSync(path.join(root, file), 'utf8');
const isThere = (document: string) => existsSync(path.join(root, document));
const lost = (named: readonly (readonly [file: string, document: string])[]) =>
  named
    .filter(([, document]) => !isThere(document))
    .map(([file, document]) => `${file}: ${document}`);

/** The links between documents are looked at by `lint-infra.sh`. Nobody looked at these, and a document that moves leaves them alone. */
test('the documents that the code names are where it says (PRJ-02)', () => {
  const named = files
    .filter((file) => !file.endsWith('.md'))
    .flatMap((file) =>
      // Not the ones of others: what comes before is the address of another repository
      Array.from(
        read(file).matchAll(/(?<![\w/-])docs\/[\w/-]+\.md/g),
        ([document]) => [file, document] as const,
      ),
    );
  expect(named.length).toBeGreaterThan(10);
  expect(lost(named)).toEqual([]);
});

test('the ones that the site and its articles lead to, in GitHub, are there (PRJ-02)', () => {
  const named = files.flatMap((file) =>
    Array.from(
      read(file).matchAll(/borjapazr\/bpaz\.dev\/blob\/main\/([\w./-]+\.md)/g),
      ([, document = '']) => [file, document] as const,
    ),
  );
  const fromThePage = Array.from(
    read('apps/web/src/making/ui/MakingPage.tsx').matchAll(/inTheRepository\('([^']+)'\)/g),
    ([, document = '']) => ['MakingPage.tsx', `docs/${document}`] as const,
  );
  expect(named.length).toBeGreaterThan(0);
  expect(fromThePage.length).toBeGreaterThan(0);
  expect(lost([...named, ...fromThePage])).toEqual([]);
});
