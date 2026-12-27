import { describe, expect, it } from 'vitest';

import { groundedAnswer } from './grounding.ts';

const given = [
  { id: 'place:vigo', title: 'Vigo', text: 'Universidade de Vigo', href: '/es/mundo/vigo' },
];

describe('answers need something to stand on', () => {
  it('keeps an answer that names a source it was given', () => {
    const answer = groundedAnswer(
      { text: 'He studied in Vigo.', sourceIds: ['place:vigo'] },
      given,
    );
    expect(answer?.citations).toEqual([
      { id: 'place:vigo', title: 'Vigo', href: '/es/mundo/vigo' },
    ]);
  });

  it('drops an answer with a source that does not exist', () => {
    expect(
      groundedAnswer({ text: 'He won a Nobel.', sourceIds: ['place:oslo'] }, given),
    ).toBeNull();
  });

  it('drops an answer with no source at all', () => {
    expect(groundedAnswer({ text: 'Trust me.', sourceIds: [] }, given)).toBeNull();
  });

  it('accepts a bare action, such as changing the theme', () => {
    const action = { type: 'set-theme', theme: 'dark' } as const;
    expect(groundedAnswer({ text: 'Done.', sourceIds: [], action }, given)?.action).toEqual(action);
  });

  it('refuses to open an article that the search did not return', () => {
    const action = { type: 'open-article', slug: 'made-up' } as const;
    expect(groundedAnswer({ text: 'Here.', sourceIds: ['place:vigo'], action }, given)).toBeNull();
  });
});
