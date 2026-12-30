import { describe, expect, it } from 'vitest';

import { createRehearsal } from './rehearsal.ts';

describe('what happens before the map is seen (PRF-12)', () => {
  it('is drawn twice for nobody: once for the shadows and once to know what it costs', () => {
    const rehearsal = createRehearsal(true);
    expect(rehearsal.isGathering).toBe(true);
    expect(rehearsal.played(0.9)).toBe(false);
    expect(rehearsal.isGathering).toBe(false);
    expect(rehearsal.isOn).toBe(true);
    expect(rehearsal.played(0.02)).toBe(true);
    expect(rehearsal.isOn).toBe(false);
  });

  it('asks a slow card again, and not for ever', () => {
    const rehearsal = createRehearsal(true);
    const said = [0.9, 0.5, 0.5, 0.5].map((cost) => rehearsal.played(cost));
    expect(said).toEqual([false, false, false, true]);
  });

  it('does not make anybody wait when there is no card', () => {
    const rehearsal = createRehearsal(true);
    expect(rehearsal.looked(0.6)).toBe(false);
    expect(rehearsal.looked(0.1)).toBe(false);
    expect(rehearsal.looked(0.6)).toBe(false);
    expect(rehearsal.looked(0.6)).toBe(true);
  });

  it('is not for who can look round while it arrives', () => {
    expect(createRehearsal(false).isOn).toBe(false);
    expect(createRehearsal(false).isGathering).toBe(false);
  });
});
