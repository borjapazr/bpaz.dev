import { describe, expect, it } from 'vitest';

import { createParty } from './party.ts';

function count(party: ReturnType<typeof createParty>, seconds: number, frame: number): number {
  let all = 0;
  for (let time = 0; time < seconds; time += frame) all += party.move(frame);
  return all;
}

describe('a party in the sky', () => {
  it('is nothing until it begins, and it ends', () => {
    const party = createParty();
    expect(count(party, 5, 1 / 60)).toBe(0);
    party.begin();
    expect(count(party, 12, 1 / 60)).toBeGreaterThan(25);
    expect(count(party, 1, 1 / 60)).toBeLessThan(3);
    expect(count(party, 10, 1 / 60)).toBe(0);
  });

  it('never sends a whole box at once, also on a slow machine', () => {
    const party = createParty();
    party.begin();
    for (let turn = 0; turn < 10; turn++) expect(party.move(2)).toBeLessThanOrEqual(2);
  });
});
