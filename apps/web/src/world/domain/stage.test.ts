import { readFileSync, statSync } from 'node:fs';
import path from 'node:path';

import { secretIds } from '@bpaz/contracts';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { scoreIds } from './soundscape.ts';
import { createStage, scoreLasts, scoreOf } from './stage.ts';

const shelf = path.join(import.meta.dirname, '../../../public/sounds');
/** What `tools/sound/record.ts` leaves of a second of music, in bytes. */
const aSecond = 128_000 / 8;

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

  it('knows how long each piece is, as it was recorded', () => {
    const list = z
      .record(z.string(), z.object({ files: z.array(z.string()) }))
      .parse(JSON.parse(readFileSync(path.join(shelf, 'list.json'), 'utf8')));
    const wrong = scoreIds.filter((id) => {
      const [file, ...others] = list[id]?.files ?? [];
      // Several takes of a sound are several ways of saying it. A scene has one music
      if (!file || others.length > 0) return true;
      const seconds = statSync(path.join(shelf, file)).size / aSecond;
      return Math.abs(seconds - scoreLasts[id]) > 0.3;
    });
    expect(wrong).toEqual([]);
  });

  it('can be heard again as soon as it is over', () => {
    const stage = createStage();
    stage.begin('crane');
    stage.move(scoreLasts.balance - 0.1);
    stage.begin('crane');
    expect(stage.score?.since).toBeCloseTo(scoreLasts.balance - 0.1);
    stage.move(0.2);
    expect(stage.score).toBeNull();
    stage.begin('crane');
    expect(stage.score).toEqual({ id: 'balance', since: 0 });
  });

  it('has nothing to play for who has no scene', () => {
    const stage = createStage();
    stage.begin('letters');
    expect(stage.score).toBeNull();
  });
});
