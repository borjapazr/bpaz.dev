import { describe, expect, it } from 'vitest';

import type { Draft } from './draft.ts';
import { type Given, groundedAnswer, leavesTheSite, standsOnSomething } from './grounding.ts';

const given: Given = {
  question: 'What does he think of Rust?',
  locale: 'en',
  sources: [
    {
      id: 'place:vigo',
      title: 'Vigo',
      text: 'Universidade de Vigo. Java and Spring',
      href: '/es/world/vigo',
    },
  ],
};
const draft = (change: Partial<Draft>): Draft => ({
  about: 'site',
  sourceIds: [],
  action: null,
  also: [],
  show: null,
  text: 'Something.',
  next: [],
  ...change,
});

describe('answers need something to stand on (AST-03)', () => {
  it('keeps an answer that names a source it was given', () => {
    const answer = groundedAnswer(draft({ sourceIds: ['place:vigo'] }), given);
    expect(answer?.citations).toEqual([
      { id: 'place:vigo', title: 'Vigo', href: '/es/world/vigo' },
    ]);
  });

  it.each([
    'He won a Nobel in 2019.',
    'Yes, he loves it.',
    'Sí, le encanta.',
    'He is married to Marisa.',
  ])('drops what stands on nothing: %s', (text) => {
    expect(groundedAnswer(draft({ text, sourceIds: ['place:oslo'] }), given)).toBeNull();
  });

  it.each([
    'I have found nothing about Rust, so I do not know.',
    'Nothing about Rust, though he has worked with Java and Spring.',
    'I am a magpie. Ask me about Borja, or about the map.',
  ])('lets her admit it, or talk about herself: %s', (text) => {
    expect(groundedAnswer(draft({ text }), given)).toMatchObject({ text, citations: [] });
  });

  it('lets her talk as a neighbour does, if she says nothing about him', () => {
    const chat = {
      about: 'chat' as const,
      text: 'Sí, y con 90 escalones. De Fisterra para arriba, todo es viento.',
    };
    expect(groundedAnswer(draft(chat), given)).toMatchObject({ text: chat.text });
    const aboutHim = draft({ about: 'chat', text: 'Sí, Borja está casado.' });
    expect(groundedAnswer(aboutHim, given)).toBeNull();
  });

  it('accepts a bare action, such as changing the theme', () => {
    const action = { type: 'set-theme', theme: 'dark' } as const;
    expect(groundedAnswer(draft({ action }), given)?.action).toEqual(action);
  });

  it('does several things in the order in which they were asked for, and not too many', () => {
    const [go, rain] = [
      { type: 'go-to-place', place: 'vigo' },
      { type: 'set-sky', moment: null, weather: 'rain' },
    ] as const;
    const answer = groundedAnswer(draft({ action: go, also: [rain, rain, rain, rain] }), given);
    expect(answer).toMatchObject({ action: go, also: [rain, rain] });
    const madeUp = { type: 'open-article', slug: 'made-up' } as const;
    expect(groundedAnswer(draft({ action: go, also: [madeUp] }), given)).toBeNull();
  });

  it('refuses to open an article that the search did not return', () => {
    const action = { type: 'open-article', slug: 'made-up' } as const;
    expect(groundedAnswer(draft({ action, sourceIds: ['place:vigo'] }), given)).toBeNull();
  });

  it('fills a drawing with our own words, and does not draw a tour that already starts', () => {
    const drawn = groundedAnswer(draft({ show: { what: 'career' } }), given);
    const [root] = drawn?.surface?.createSurface.components ?? [];
    expect(root).toMatchObject({ id: 'root', component: 'Timeline' });
    const stops: ['vigo', 'santiago'] = ['vigo', 'santiago'];
    const leaving = groundedAnswer(
      draft({ show: { what: 'tour', stops }, action: { type: 'start-tour', stops } }),
      given,
    );
    expect(leaving?.surface).toBeUndefined();
  });

  it('suggests two questions at most, and short ones', () => {
    const next = ['Where?', 'x'.repeat(200), 'When?', 'Who?'];
    expect(groundedAnswer(draft({ sourceIds: ['place:vigo'], next }), given)?.next).toEqual([
      'Where?',
      'When?',
    ]);
  });
});

describe('while it is being written', () => {
  it('leaves the site when it says so, writes a program or has not said it yet (AST-17)', () => {
    expect(leavesTheSite({ about: 'site', text: 'He studied in Vigo.' })).toBe(false);
    expect(leavesTheSite({ about: 'other' })).toBe(true);
    expect(leavesTheSite({ about: 'site', text: 'Sure: ```python' })).toBe(true);
    expect(leavesTheSite({ sourceIds: ['place:vigo'] })).toBe(true);
  });

  it('is known what it stands on before the first word', () => {
    expect(standsOnSomething({}, given)).toBe(false);
    expect(standsOnSomething({ sourceIds: ['place:oslo'] }, given)).toBe(false);
    expect(standsOnSomething({ sourceIds: ['place:vigo'] }, given)).toBe(true);
  });
});
