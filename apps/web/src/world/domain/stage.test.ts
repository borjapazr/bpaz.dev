import { secretIds } from '@bpaz/contracts';
import { describe, expect, it } from 'vitest';

import { scoreIds } from './soundscape.ts';
import { createStage, scoreOf } from './stage.ts';

describe('the music of the scenes (SND-04)', () => {
  it('has a piece for each scene, and never the same one twice', () => {
    const pieces = Object.values(scoreOf);
    expect(new Set(pieces).size).toBe(pieces.length);
    expect(new Set(pieces)).toEqual(new Set(scoreIds));
    expect(Object.keys(scoreOf).every((id) => secretIds.some((known) => known === id))).toBe(true);
  });

  it('goes with the scene, and does not begin again if it is pressed in the middle', () => {
    const stage = createStage();
    expect(stage.score).toBeNull();
    stage.begin('torc');
    stage.move(5);
    stage.begin('torc');
    expect(stage.score).toEqual({ id: 'chase', since: 5 });
    // Another scene takes its place
    stage.begin('whale');
    expect(stage.score).toEqual({ id: 'deep', since: 0 });
  });

  it('ends by itself, or when whoever was looking goes somewhere else', () => {
    const stage = createStage();
    stage.begin('swords');
    stage.move(60);
    expect(stage.score).toBeNull();
    stage.begin('swords');
    expect(stage.score).toEqual({ id: 'duel', since: 0 });
    stage.leave();
    expect(stage.score).toBeNull();
  });

  it('has nothing to play for who has no scene', () => {
    const stage = createStage();
    stage.begin('letters');
    expect(stage.score).toBeNull();
  });
});
