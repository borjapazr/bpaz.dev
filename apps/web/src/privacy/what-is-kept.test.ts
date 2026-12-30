import { globSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { expect, it } from 'vitest';

const source = resolve(import.meta.dirname, '..');
const writes = /(?:local|session)Storage\.setItem|document\.cookie|indexedDB|caches\.open/;

it('keeps nothing in the browser that the privacy page does not tell (SEC-04)', () => {
  const who = globSync('**/*.{ts,tsx}', { cwd: source })
    .filter((file) => !file.includes('.test.'))
    .filter((file) => writes.test(readFileSync(join(source, file), 'utf8')));
  // Somebody new here is also new in `packages/content/src/privacy`, in the paragraph of the device and in three languages
  expect(who.toSorted()).toEqual([
    'shared/stage/entrance-memory.ts',
    'shared/stage/sound-switch.ts',
    'shared/theme/theme.ts',
    'world/ui/map-health.ts',
    'world/ui/memory.ts',
  ]);
});
