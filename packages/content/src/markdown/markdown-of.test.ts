import { locales, placeIds, toPublicPath } from '@bpaz/contracts';
import { describe, expect, it, test } from 'vitest';

import { indexForAgents, markdownOf } from './markdown-of.ts';

const published = { drafts: false };
const drafts = { drafts: true };

describe('every page as Markdown (AGT-01)', () => {
  const paths = [
    '',
    '/about',
    '/making',
    '/privacy',
    '/writing',
    '/world',
    ...placeIds.map((id) => `/world/${id}`),
  ];
  const addresses = locales.flatMap((locale) =>
    paths.map((path) => toPublicPath(`/${locale}${path}`)),
  );

  it.each(addresses)('%s has one title and nothing undefined', (address) => {
    const text = markdownOf(address, published);
    expect(text).toMatch(/^# \S/);
    expect(text?.match(/^# /gm)).toHaveLength(1);
    expect(text).not.toMatch(/undefined|\[object/);
  });

  it('gives an article as it was written, and a draft only to who writes it', () => {
    const address = '/es/escritos/abliterated-models';
    expect(markdownOf(address, drafts)).toContain('```python');
    expect(markdownOf(address, drafts)).not.toContain('emblem:');
    expect(markdownOf(address, published)).toBeNull();
  });

  it.each(['/', '/fr', '/es/nope', '/es/mundo/atlantis', '/es/mundo/vigo/more'])(
    'says that %s does not exist',
    (address) => {
      expect(markdownOf(address, published)).toBeNull();
    },
  );
});

test('the index for agents only links pages that exist', () => {
  const addresses = [
    ...indexForAgents(published).matchAll(/https:\/\/bpaz\.dev(\/en[^)`\s]*)\.md/g),
  ];
  expect(addresses.length).toBeGreaterThan(placeIds.length);
  const missing = addresses.filter(([, address = '']) => markdownOf(address, published) === null);
  expect(missing).toEqual([]);
});
