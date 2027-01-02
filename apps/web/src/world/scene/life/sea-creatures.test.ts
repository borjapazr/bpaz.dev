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

const seaWith = (calm: boolean) =>
  createSeaCreatures(file(), {
    boatsIn: () => [],
    isSeen: () => true,
    calm,
    onTouch: () => {},
    isTaken: () => false,
    onRise: () => {},
    onSound: () => {},
  });
const howMany = ({ objects }: ReturnType<typeof seaWith>) =>
  objects.filter(({ visible }) => visible).length;

describe('who lives in the sea, when nothing moves (LIF-24)', () => {
  it('is there if somebody has come to see it, and goes when they do', () => {
    const sea = seaWith(true);
    sea.paint(createMood());
    const onlyTheBottle = howMany(sea);
    sea.summon('nautilus');
    sea.look?.();
    expect(howMany(sea)).toBe(onlyTheBottle + 1);
    sea.summon(null);
    sea.look?.();
    expect(howMany(sea)).toBe(onlyTheBottle);
  });

  it('comes up by itself on a machine that cannot keep up, where who is called still moves', () => {
    const sea = seaWith(true);
    sea.move(0.1, 0);
    const onlyTheBottle = howMany(sea);
    sea.summon('whale');
    sea.look?.();
    expect(howMany(sea)).toBe(onlyTheBottle);
    for (let second = 0; second < 8; second++) sea.move(1, second);
    expect(howMany(sea)).toBeGreaterThan(onlyTheBottle);
  });
});
