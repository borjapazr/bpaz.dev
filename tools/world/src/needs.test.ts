import path from 'node:path';

import { expect, it } from 'vitest';

import { missing } from './needs.ts';

const root = path.join(import.meta.dirname, '../../..');
const ground = { file: path.join(root, 'art/build/plain/ground.glb'), how: 'Run `amend` first.' };
const beyond = { file: '/somewhere/else/beyond.png', how: 'Say where it is.' };

it('says what is missing, from the root of the repository, and how to have it', () => {
  expect(missing([ground, beyond], () => false)).toBe(
    'Not there: art/build/plain/ground.glb. Run `amend` first.\nNot there: /somewhere/else/beyond.png. Say where it is.',
  );
});

it('says only once how to have what comes from the same place', () => {
  const roads = { ...ground, file: path.join(root, 'art/build/plain/roads.glb') };
  expect(missing([ground, roads], () => false)).toBe(
    'Not there: art/build/plain/ground.glb, art/build/plain/roads.glb. Run `amend` first.',
  );
});

it('says nothing of what is there', () => {
  expect(missing([ground, beyond], (file) => file === beyond.file)).not.toContain('beyond');
  expect(missing([ground, beyond], () => true)).toBeNull();
});
