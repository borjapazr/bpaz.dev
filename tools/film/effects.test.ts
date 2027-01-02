import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

import { describe, expect, test } from 'vitest';
import { z } from 'zod';

import { effects, heardIn } from './effects.ts';
import { shots } from './shots.ts';
import { tallShots, timelineOf } from './timeline.ts';

const root = path.join(import.meta.dirname, '../..');
const list = z
  .record(z.string(), z.unknown())
  .parse(JSON.parse(readFileSync(path.join(root, 'apps/web/public/sounds/list.json'), 'utf8')));
const recorded = new Set([
  ...Object.keys(list),
  ...readdirSync(path.join(root, 'art/sounds/takes')).map((file) => file.replace(/-\d+\.mp3$/, '')),
]);
const clashes = (seconds: number) => heardIn([{ name: 'duel', at: 0, seconds }]).length;

describe('what is heard over the music', () => {
  test('every one has its shot in the film', () => {
    const names = new Set(shots.map(({ name }) => name));
    expect(effects.filter(({ shot }) => !names.has(shot))).toEqual([]);
  });

  test('every one has been recorded', () => {
    expect(effects.filter(({ sound }) => !recorded.has(sound))).toEqual([]);
  });

  test('all of them are under the music, and go before the next but one begins', () => {
    expect(effects.filter(({ under }) => under < 3)).toEqual([]);
    const late = [shots, tallShots].flatMap((film) => {
      const { cuts } = timelineOf(film);
      return heardIn(cuts).filter(({ shot, second, seconds }) => {
        const next = cuts[cuts.findIndex(({ name }) => name === shot) + 1];
        return next !== undefined && second + seconds > next.at + next.seconds;
      });
    });
    expect(late).toEqual([]);
  });

  test('a sound goes where its shot goes', () => {
    const cuts = [{ name: 'whale', at: 30, seconds: 1.5 }];
    expect(heardIn(cuts).map(({ sound, second }) => [sound, second])).toEqual([['breath', 30.05]]);
  });

  test('a shot that is shorter does not leave its last blow in the next one', () => {
    expect([clashes(2), clashes(1.5)]).toEqual([2, 1]);
  });
});
