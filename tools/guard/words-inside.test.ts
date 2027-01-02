import { expect, it } from 'vitest';

import { isBinary, wordsInside } from './words-inside.ts';

/** A model with nothing but its words. */
function modelOf(description: object): Buffer {
  const text = Buffer.from(JSON.stringify(description));
  const head = Buffer.alloc(20);
  head.write('glTF');
  head.writeUInt32LE(text.length, 12);
  return Buffer.concat([head, text, Buffer.from([0, 1, 2, 3])]);
}

it('reads the names of a model, and not its numbers', () => {
  const words = wordsInside(
    'house.glb',
    modelOf({ nodes: [{ name: 'the house of somebody' }], accessors: [{ max: [600_123_456] }] }),
  );
  expect(words).toContain('the house of somebody');
  expect(words.join(' ')).not.toContain('600123456');
});

it('does not take the place of something in a list for one of its words', () => {
  const words = wordsInside(
    'town.glb',
    modelOf({ accessors: Array.from({ length: 1235 }, () => ({ type: 'VEC3' })) }),
  );
  expect(words).toContain('VEC3');
  expect(words).not.toContain('1234');
});

it('reads what a camera writes in a picture', () => {
  const picture = Buffer.concat([
    Buffer.from([0xff, 0xd8, 0xff, 0xe1, 0]),
    Buffer.from('Exif taken by a camera'),
    Buffer.from([0, 7, 200]),
  ]);
  expect(wordsInside('walk.jpg', picture)).toContain('Exif taken by a camera');
});

it('knows what is not text by its name', () => {
  expect(['a/map.GLB', 'photo.jpeg', 'song.mp3'].every(isBinary)).toBe(true);
  expect(['README.md', 'list.json', 'scene.py'].some(isBinary)).toBe(false);
});
