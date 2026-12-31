import { Group, Mesh, MeshLambertMaterial } from 'three';

import type { Point3 } from '../../domain/camera.ts';
import { knocks, leanAt, rockingLasts, rockingStone } from '../../domain/life/rocking.ts';
import { extendMaterial } from '../materials/extend-material.ts';
import { stonePiece } from '../materials/granite.ts';
import { streetLight } from '../materials/street-light.ts';
import { type Moving, shapeOf } from './moving.ts';
import { roundToy, type Toy } from './toys.ts';

export interface RockingStone extends Moving {
  readonly toys: readonly Toy[];
}

interface Options {
  readonly isStill: boolean;
  readonly heightAt: (x: number, z: number) => number;
  readonly onTouch: (saying: number) => void;
  /** How hard it touches the rock, from 0 to 1. */
  readonly onKnock: (at: Point3, strength: number) => void;
}

/** A stone of tons that a finger moves: a pedra de abalar. */
export function createRockingStone(
  file: Group,
  { isStill, heightAt, onTouch, onKnock }: Options,
): RockingStone {
  const granite = new MeshLambertMaterial({ vertexColors: true });
  extendMaterial(granite, [stonePiece, streetLight]);
  const top = new Mesh(shapeOf(file, 'move_stone'), granite);
  const bed = new Mesh(shapeOf(file, 'move_stone-bed'), granite);
  const whole = new Group();
  // Half of the rock on which it rests is under the grass
  const ground = heightAt(rockingStone.x, rockingStone.z) + 0.1;
  whole.position.set(rockingStone.x, ground, rockingStone.z);
  whole.rotation.y = rockingStone.turn;
  for (const mesh of [top, bed]) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
  }
  whole.add(bed, top);
  const middle = { ...rockingStone, y: ground + 0.4 };
  let since = Infinity;
  let pushes = 0;
  let knocked = 0;

  return {
    objects: [whole],
    toys: [
      roundToy(
        () => middle,
        1.5,
        () => {
          onTouch(pushes > 0 ? 1 : 0);
          pushes++;
          if (isStill) return;
          since = 0;
          knocked = 0;
        },
      ),
    ],
    paint() {
      // It takes the light of the map
    },
    move(elapsed) {
      if (since > rockingLasts) return;
      since += elapsed;
      const lean = leanAt(since);
      // It rolls on its belly: it goes a bit to the side to which it leans
      top.rotation.z = -lean;
      top.position.x = lean * 0.55;
      const next = knocks[knocked];
      if (next === undefined || since < next) return;
      knocked++;
      onKnock(middle, 0.34 / knocked);
    },
  };
}
