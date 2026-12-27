import type { SecretId } from '@bpaz/contracts';
import type { Group, Vector3 } from 'three';

import type { Point3 } from '../domain/camera.ts';
import type { HeightMap } from '../domain/height-map.ts';
import type { Copita } from './copita.ts';
import type { Dust } from './dust.ts';
import type { Hearing } from './hearing.ts';
import { createLetters, type Letters } from './letters.ts';
import type { Life } from './life/create-life.ts';
import type { Moving } from './life/moving.ts';
import { createNight } from './life/night.ts';
import { createSeaCreatures } from './life/sea-creatures.ts';
import { loadModel } from './load-layer.ts';
import { createToys, roundToy, type Toys } from './toys.ts';

/** Where the four bikes lie, next to the hillfort. */
const bikes = { x: -22.8, y: 4.15, z: 20.7 };

interface Options {
  readonly ground: HeightMap;
  readonly tops: HeightMap;
  readonly dust: Dust;
  readonly calm: boolean;
  readonly hearing: () => Hearing | null;
  /** From where the visitor looks. */
  readonly eye: () => Vector3;
  /** Whether a point is on the screen, with nothing of the page over it. */
  readonly isSeen: (at: Point3) => boolean;
  /** Some have more than one thing to say. */
  readonly onSecret: (secret: SecretId, saying: number) => void;
}

export interface Secrets extends Pick<Toys, 'find'> {
  /** The stones of the name are here. */
  bringLetters(layer: Group): void;
  bringCopita(copita: Copita): void;
  /** Who lives in the sea. Still means only what does not come up by itself. */
  bringCreatures(boatsIn: Life['boatsIn'], isStill: boolean): Promise<Moving>;
  /** What only happens when it is dark. */
  bringNight(): Promise<Moving>;
  move(elapsed: number): ReturnType<Letters['move']>;
}

const still = { picture: false, shadows: false };

/** What the map hides: things that answer when they are pressed, and that nobody announces. */
export function createSecrets({
  ground,
  tops,
  dust,
  calm,
  hearing,
  eye,
  isSeen,
  onSecret,
}: Options): Secrets {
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
    find: (from, way) => toys.find(from, way),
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
          hearing()?.once('stone', at, strength);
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
    async bringCreatures(boatsIn, isStill) {
      const creatures = createSeaCreatures(await loadModel('sea-life'), {
        boatsIn,
        isSeen: ({ x, z }) => isSeen({ x, y: 1, z }),
        calm: isStill,
        onTouch: onSecret,
        onSound(sound, { x, z }) {
          hearing()?.once(sound, { x, y: 0, z }, sound === 'breath' ? 1 : 0.6);
        },
      });
      toys.add(...creatures.toys);
      return creatures;
    },
    async bringNight() {
      const night = createNight(await loadModel('night'), {
        eye,
        isSeen,
        heightAt: (x, z) => ground.smoothAt(x, z),
        onFound: onSecret,
      });
      toys.add(...night.toys);
      return night;
    },
    move: (elapsed) => letters?.move(elapsed) ?? still,
  };
}
