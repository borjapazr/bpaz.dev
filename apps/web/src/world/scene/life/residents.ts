import type { Group, Object3D, Scene, Vector3 } from 'three';

import type { layersOfHair } from '../../domain/hair.ts';
import type { LayerFile } from '../../layers.ts';
import type { Due } from '../due.ts';
import type { Relief } from '../land/relief.ts';
import type { Mood } from '../sky/moods.ts';
import { type Borja, createBorja } from './borja.ts';
import { type Copita, createCopita } from './copita.ts';
import { createLp45, type Lp45 } from './lp45.ts';

interface Options {
  readonly scene: Scene;
  readonly due: Due;
  readonly calm: boolean;
  /** What there is to spend on her hair. */
  readonly room: keyof typeof layersOfHair;
  readonly relief: Pick<Relief, 'tops' | 'measure'>;
  readonly mood: () => Mood;
  readonly isNight: () => boolean;
  /** They are building the map in front of somebody. */
  readonly isBeingBuilt: () => boolean;
  /** Takes charge of whoever has joints. */
  readonly join: (somebody: Object3D) => void;
  readonly onCopita: (copita: Copita) => void;
}

/** Borja, his dog and the disco at the side of the road: they come with the land, and they are not of it. */
export interface Residents {
  readonly borja: Borja | null;
  /** One of them has arrived. True when there is nothing else to be done with it, and false if it is also a house. */
  readonly settle: (file: LayerFile, group: Group) => boolean;
  /** Nobody is building any more: they can be seen. */
  appear(): void;
  paint(mood: Mood): void;
  /** The disco is built when it gets dark, and taken down in the morning. */
  build(elapsed: number): void;
  /** In each drawing, with the seconds since the last one. */
  live(step: number, seconds: number, eye: Vector3): void;
  /** For who asks for less movement: each one is where they have to be. */
  hold(): void;
}

export function createResidents({
  scene,
  due,
  calm,
  room,
  relief,
  mood,
  isNight,
  isBeingBuilt,
  join,
  onCopita,
}: Options): Residents {
  let borja: Borja | null = null;
  let copita: Copita | null = null;
  let lp45: Lp45 | null = null;

  function welcome(group: Group): void {
    group.visible = !isBeingBuilt();
    scene.add(group);
    join(group);
  }

  return {
    get borja() {
      return borja;
    },
    settle(file, group) {
      if (file === 'copita') {
        copita = createCopita(group, room);
        onCopita(copita);
        welcome(copita.group);
        return true;
      }
      if (file === 'borja') {
        borja = createBorja(group);
        borja.paint(mood());
        borja.group.updateMatrixWorld(true);
        relief.measure(borja.group, relief.tops);
        welcome(borja.group);
        return true;
      }
      if (file === 'lp45')
        lp45 = createLp45(group, { isThere: calm || (isBeingBuilt() && isNight()) });
      return false;
    },
    appear() {
      for (const one of [copita, borja]) if (one) one.group.visible = true;
    },
    paint(now) {
      borja?.paint(now);
    },
    build(elapsed) {
      const works = lp45?.build(calm ? 99 : elapsed, isNight());
      if (works?.moved) due.picture = true;
      if (works?.shadow) due.shadows = true;
    },
    hold() {
      if (borja?.hold()) due.shadows = true;
    },
    live(step, seconds, eye) {
      // When he goes for a walk she goes with him
      if (borja?.live(step, seconds, eye, copita?.isResting ?? true)) due.shadows = true;
      copita?.run(step, seconds, borja?.beside ?? null);
    },
  };
}
