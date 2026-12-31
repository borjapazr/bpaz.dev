import { describe, expect, it } from 'vitest';

import { keepAccounts } from './card-accounts.ts';

/** A card that only remembers what it has been asked for. */
function createCard() {
  const alive = new Set<object>();
  const make = () => {
    const one = {};
    alive.add(one);
    return one;
  };
  const forget = (one: object | null) => {
    if (one) alive.delete(one);
  };
  const kinds = [
    'Texture',
    'Buffer',
    'Renderbuffer',
    'Framebuffer',
    'VertexArray',
    'Program',
    'Shader',
  ];
  // As in a browser, the card itself has nothing of its own
  const kindOfCard = Object.fromEntries(
    kinds.flatMap((kind) => [
      [`create${kind}`, make],
      [`delete${kind}`, forget],
    ]),
  );
  const card: WebGL2RenderingContext = Object.create(kindOfCard);
  return { card, alive };
}

describe('what is asked of a card is given back (PRF-06)', () => {
  it('deletes what nobody else has deleted, of every kind', () => {
    const { card, alive } = createCard();
    const accounts = keepAccounts(card);
    card.createTexture();
    card.createBuffer();
    card.createRenderbuffer();
    card.createFramebuffer();
    card.createVertexArray();
    card.createProgram();
    card.createShader(35_633);
    expect(alive.size).toBe(7);
    expect(accounts.open).toBe(7);
    accounts.close();
    expect(alive.size).toBe(0);
    expect(accounts.open).toBe(0);
  });

  it('does not delete twice what has already gone', () => {
    const { card, alive } = createCard();
    const accounts = keepAccounts(card);
    const [first, second] = [card.createTexture(), card.createTexture()];
    card.deleteTexture(first);
    card.deleteTexture(null);
    expect(accounts.open).toBe(1);
    expect(alive.has(second)).toBe(true);
    accounts.close();
    expect(alive.size).toBe(0);
  });

  it('has nothing for whoever comes when it is closed', () => {
    const { card, alive } = createCard();
    const accounts = keepAccounts(card);
    card.createBuffer();
    accounts.close();
    card.createProgram();
    expect(alive.size).toBe(0);
    expect(accounts.open).toBe(0);
  });

  it('begins again on a card that has been here before', () => {
    const { card, alive } = createCard();
    keepAccounts(card).close();
    const accounts = keepAccounts(card);
    card.createTexture();
    expect(alive.size).toBe(1);
    expect(accounts.open).toBe(1);
    accounts.close();
    expect(alive.size).toBe(0);
  });
});
