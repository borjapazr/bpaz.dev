import { describe, expect, test } from 'vitest';

import { cuesOf, longest, shortest, written } from './captions.ts';
import { shots } from './shots.ts';
import { tallShots, timelineOf } from './timeline.ts';
import { type Language, languages } from './words.ts';

const films = { wide: timelineOf(shots), tall: timelineOf(tallShots) };
const every = Object.entries(films).flatMap(([name, film]) =>
  languages.map((language) => ({ name: `${name}, ${language}`, film, language })),
);
const texts = (language: Language) => cuesOf(films.wide, language).map(({ text }) => text);

describe('the captions of the trailer', () => {
  test.each(every)('$name: one thing at a time, and time to read it', ({ film, language }) => {
    const cues = cuesOf(film, language);
    expect(cues.length).toBeGreaterThan(8);
    for (const [index, { from, to }] of cues.entries()) {
      expect(to - from).toBeGreaterThanOrEqual(1);
      expect(to - from).toBeLessThanOrEqual(longest + 0.001);
      expect(to).toBeLessThanOrEqual(cues[index + 1]?.from ?? film.end);
    }
  });

  test('the big words are only for who does not read them in the picture', () => {
    expect(texts('en')).toContain('The sea, what I write.');
    expect(texts('gl')).toContain('O mar, o que escribo.');
    expect(texts('es').filter((text) => !/^[[♪]/.test(text))).toEqual([]);
  });

  test('a note about the music waits for its gap, and if there is none it is not said', () => {
    const film = {
      cuts: [
        { name: 'skim', at: 0, seconds: 2 },
        { name: 'jen', at: 2 + shortest / 2, seconds: 4 },
      ],
      end: 7,
    };
    expect(cuesOf(film, 'en').map(({ text }) => text)).toEqual([
      'Galicia in miniature.',
      '♪ The music steps back ♪',
    ]);
  });

  test('they are written as a browser reads them', () => {
    expect(written([{ from: 61.5, to: 63, text: 'Goal' }])).toBe(
      'WEBVTT\n\n00:01:01.500 --> 00:01:03.000\nGoal\n',
    );
  });

  test('what translates the big words is not on top of them', () => {
    const [, ...cues] = written(cuesOf(films.tall, 'en')).split('\n\n');
    const high = cues.filter((cue) => cue.includes('line:10%')).map((cue) => cue.split('\n')[1]);
    expect(high).toHaveLength(4);
    expect(high).toContain('The sea, what I write.');
  });
});
