import { secretIds } from '@bpaz/contracts';
import { describe, expect, it } from 'vitest';

import { lengthOf, motifs, notesOf, pitchOf, type ScoredSecret } from './motifs.ts';

const scored: readonly ScoredSecret[] = ['bikes', 'two-magpies', 'galleon', 'tractor'];
const all = Object.entries(motifs);

describe('what a secret sounds like when it is found (SND-04)', () => {
  it('is something for every one of them', () => {
    expect(new Set([...Object.keys(motifs), ...scored])).toEqual(new Set(secretIds));
  });

  it.each(all)('%s: is short, and all its notes exist', (_, motif) => {
    expect(notesOf(motif).length).toBeGreaterThan(6);
    expect(lengthOf(motif)).toBeGreaterThan(1.4);
    expect(lengthOf(motif)).toBeLessThan(5);
  });

  it('is never the same twice', () => {
    const melodies = all.map(([, { parts }]) => parts[0]?.notes.replaceAll(/[ .-]+/g, ' '));
    expect(new Set(melodies).size).toBe(all.length);
  });

  it('knows how high each note is', () => {
    expect(pitchOf('A4')).toBe(440);
    expect(pitchOf('C4')).toBeCloseTo(261.63, 1);
    expect(pitchOf('Bb3')).toBeCloseTo(pitchOf('A#3'));
    expect(() => pitchOf('H4')).toThrow(/H4/);
  });

  it('holds a note until the next one', () => {
    const [first, second] = notesOf({
      step: 0.5,
      parts: [{ player: 'harp', notes: 'A4 - - . C5' }],
    });
    expect(first).toMatchObject({ at: 0, lasts: 1.5 });
    expect(second).toMatchObject({ at: 2, lasts: 0.5 });
  });
});
