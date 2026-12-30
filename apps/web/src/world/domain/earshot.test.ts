import { describe, expect, it } from 'vitest';

import { createEarshot } from './earshot.ts';

describe('which sounds are open (SND-11)', () => {
  it('does not bring what is only heard on the way to another place', () => {
    const earshot = createEarshot<string>();
    expect(earshot.look('traffic', true, 0)).toBe('nothing');
    expect(earshot.look('traffic', true, 0.4)).toBe('nothing');
    expect(earshot.look('traffic', false, 0.5)).toBe('nothing');
    // It begins to count again
    expect(earshot.look('traffic', true, 0.6)).toBe('nothing');
    expect(earshot.look('traffic', true, 1.4)).toBe('nothing');
    expect(earshot.look('traffic', true, 1.6)).toBe('has-to-be-here');
  });

  it('keeps for a while what has just been heard, and then lets it go once', () => {
    const earshot = createEarshot<string>();
    earshot.look('mill', true, 0);
    expect(earshot.look('mill', true, 1)).toBe('has-to-be-here');
    expect(earshot.look('mill', false, 5)).toBe('has-to-be-here');
    expect(earshot.look('mill', true, 9)).toBe('has-to-be-here');
    expect(earshot.look('mill', false, 20)).toBe('has-to-be-here');
    expect(earshot.look('mill', false, 21.5)).toBe('can-go');
    expect(earshot.look('mill', false, 22)).toBe('nothing');
  });

  it('has only a few open, however long the walk is', () => {
    const earshot = createEarshot<number>();
    const open = new Set<number>();
    let most = 0;
    for (let tenth = 0; tenth < 6000; tenth++) {
      const now = tenth / 10;
      for (let place = 0; place < 60; place++) {
        const said = earshot.look(place, Math.floor(now / 10) === place, now);
        if (said === 'has-to-be-here') open.add(place);
        if (said === 'can-go') open.delete(place);
      }
      most = Math.max(most, open.size);
    }
    expect(most).toBeLessThanOrEqual(3);
  });
});
