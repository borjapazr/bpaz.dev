import type { SecretId } from '@bpaz/contracts';
import type { Group } from 'three';

import type { HeightMap } from '../domain/height-map.ts';
import type { Copita } from './copita.ts';
import type { Dust } from './dust.ts';
import type { Hearing } from './hearing.ts';
import { createLetters, type Letters } from './letters.ts';
import { createToys, roundToy, type Toys } from './toys.ts';

/** Where the four bikes lie, next to the hillfort. */
const bikes = { x: -22.8, y: 4.15, z: 20.7 };

interface Options {
  readonly ground: HeightMap;
  readonly tops: HeightMap;
  readonly dust: Dust;
  readonly calm: boolean;
  readonly hearing: () => Hearing | null;
  /** Some have more than one thing to say. */
  readonly onSecret: (secret: SecretId, saying: number) => void;
}

export interface Secrets extends Pick<Toys, 'find'> {
  /** The stones of the name are here. */
  bringLetters(layer: Group): void;
  bringCopita(copita: Copita): void;
  move(elapsed: number): ReturnType<Letters['move']>;
}

const still = { picture: false, shadows: false };

/** What the map hides: things that answer when they are pressed, and that nobody announces. */
export function createSecrets({ ground, tops, dust, calm, hearing, onSecret }: Options): Secrets {
  const toys = createToys(tops);
  let letters: Letters | null = null;
  toys.add(
    roundToy(
      () => bikes,
      1.7,
      () => {
        onSecret('bikes', 0);
      },
    ),
  );
  return {
    find: (eye, way) => toys.find(eye, way),
    bringLetters(layer) {
      letters = createLetters({
        layer,
        ground,
        dust,
        calm,
        onPush(areAllDown) {
          onSecret('letters', areAllDown ? 1 : 0);
        },
        onBlow(at, strength) {
          hearing()?.dropStone(at, strength);
        },
      });
      toys.add(...letters.toys);
    },
    bringCopita(copita) {
      const touch = () => {
        if (!calm) copita.jump();
        onSecret('copita', 0);
      };
      toys.add(roundToy(() => copita.group.position, 0.7, touch));
    },
    move: (elapsed) => letters?.move(elapsed) ?? still,
  };
}
