import { BoxGeometry, Group, Mesh } from 'three';
import { describe, expect, it } from 'vitest';

import { createMood } from '../sky/moods.ts';
import { createSeaCreatures } from './sea-creatures.ts';

/** A file with something in the place of each creature. */
function file(): Group {
  const parts = new Group();
  for (const name of ['whale', 'fluke', 'dolphin', 'arm', 'octopus', 'nautilus', 'bottle']) {
    const mesh = new Mesh(new BoxGeometry());
    mesh.name = `move_${name}`;
    parts.add(mesh);
  }
  return parts;
}

describe('who lives in the sea, when nothing moves (LIF-24)', () => {
  it('is there if somebody has come to see it, and goes when they do', () => {
    const sea = createSeaCreatures(file(), {
      boatsIn: () => [],
      isSeen: () => true,
      calm: true,
      onTouch: () => {},
      isTaken: () => false,
      onRise: () => {},
      onSound: () => {},
    });
    const howMany = () => sea.objects.filter(({ visible }) => visible).length;
    sea.paint(createMood());
    const onlyTheBottle = howMany();
    sea.summon('nautilus');
    sea.look?.();
    expect(howMany()).toBe(onlyTheBottle + 1);
    sea.summon(null);
    sea.look?.();
    expect(howMany()).toBe(onlyTheBottle);
  });
});
