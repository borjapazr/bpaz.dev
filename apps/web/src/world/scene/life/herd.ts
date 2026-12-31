import {
  DoubleSide,
  DynamicDrawUsage,
  type Group,
  InstancedBufferAttribute,
  InstancedMesh,
  MeshLambertMaterial,
  Object3D,
  type Vector3,
} from 'three';

import {
  type Coat,
  cowAt,
  cowOnItsWay,
  herd,
  meadows,
  neckTowards,
} from '../../domain/life/herd.ts';
import { roams } from '../camera/lookout.ts';
import { type Extension, extendMaterial } from '../materials/extend-material.ts';
import { streetLight } from '../materials/street-light.ts';
import { type Moving, shapeOf } from './moving.ts';

const size = 1.04;
const coats = ['blonde', 'patched'] as const satisfies readonly Coat[];

/** The name of a cow in `herd.glb`. The night needs one too. */
export const cowNamed = (coat: Coat) => `move_cow-${coat}`;

/**
 * One cow is sculpted with its head up, and bends from its shoulders: the farther along the neck, the
 * more it follows. `pose` is how low the head is, how much it looks to a side, its nod and its tail.
 */
const bending: Extension = {
  name: 'bending-cow',
  vertexHead: `attribute vec4 pose;
    vec3 aroundX(vec3 at, float angle) {
      float c = cos(angle); float s = sin(angle);
      return vec3(at.x, at.y * c - at.z * s, at.y * s + at.z * c);
    }
    vec3 aroundY(vec3 at, float angle) {
      float c = cos(angle); float s = sin(angle);
      return vec3(at.x * c + at.z * s, at.y, at.z * c - at.x * s);
    }`,
  vertexBody: `{
    vec3 joint = vec3(0.0, 0.66, 0.3);
    float along = smoothstep(0.3, 0.72, position.z) * smoothstep(0.4, 0.56, position.y);
    float bend = along * (pose.x * 1.12 + pose.z);
    float side = along * pose.y;
    transformed = joint + aroundX(aroundY(position - joint, side), bend);
    // The neck gets longer when it goes down: it has to reach the grass
    transformed += vec3(0.0, -0.1, 0.02) * along * pose.x;
    vec3 looks = aroundX(aroundY(normal, side), bend);
    float hangs = step(position.z, -0.545) * (1.0 - smoothstep(0.25, 0.7, position.y));
    transformed.x += hangs * pose.w * 0.32;
    #ifdef USE_INSTANCING
      looks = mat3(instanceMatrix) * looks;
    #endif
    vNormal = normalize(normalMatrix * looks);
  }`,
};

interface Options {
  readonly eye: () => Vector3;
  readonly isStill: boolean;
  /** How far on the road the ones by the river are, from 0 to 1. */
  readonly crossing: () => number;
  readonly heightAt: (x: number, z: number) => number;
}

/** The cows of the meadows: they eat, chew, chase flies away, and look at whoever comes. */
export function createHerd(file: Group, { eye, isStill, crossing, heightAt }: Options): Moving {
  const place = new Object3D();
  place.scale.setScalar(size);
  // Each meadow on its own: they are far from each other, and only one of them is ever seen from near
  const kinds = coats.flatMap((coat) => meadows.map((meadow) => ({ coat, meadow })));
  const groups = kinds.map(({ coat, meadow }) => {
    const cows = herd.flatMap((cow, index) =>
      cow.coat === coat && cow.meadow === meadow ? [{ cow, index }] : [],
    );
    const shape = shapeOf(file, cowNamed(coat));
    const pose = new InstancedBufferAttribute(new Float32Array(cows.length * 4), 4);
    pose.setUsage(DynamicDrawUsage);
    shape.setAttribute('pose', pose);
    const skin = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
    extendMaterial(skin, [bending, streetLight]);
    const mesh = new InstancedMesh(shape, skin, cows.length);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    for (const [at, { cow }] of cows.entries()) {
      place.position.set(cow.x, cow.y, cow.z);
      place.rotation.y = cow.turn;
      place.updateMatrix();
      mesh.setMatrixAt(at, place.matrix);
    }
    mesh.name = `cows-${meadow}`;
    return { mesh: roams(mesh), pose, cows };
  });

  let wasAway = 0;
  function walk(amount: number, seconds: number): void {
    for (const { mesh, cows } of groups) {
      for (const [at, { cow, index }] of cows.entries()) {
        const { x, z, turn } = cowOnItsWay(cow, index, amount);
        if (x === cow.x && amount > 0) continue;
        const isWalking = amount > 0 && amount < 1;
        const steps = isWalking ? Math.abs(Math.sin(seconds * 6 + index)) * 0.02 : 0;
        place.position.set(x, amount > 0 ? heightAt(x, z) + steps : cow.y, z);
        place.rotation.y = turn;
        place.updateMatrix();
        mesh.setMatrixAt(at, place.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  function move(_elapsed: number, seconds: number): void {
    const who = eye();
    const away = crossing();
    if (away > 0 || wasAway > 0) walk(away, seconds);
    wasAway = away;
    for (const { pose, cows } of groups) {
      for (const [at, { cow, index }] of cows.entries()) {
        const { low, attention, nod, tail } = cowAt(seconds, index);
        pose.setXYZW(at, low, neckTowards(cow, who) * attention, nod, tail);
      }
      pose.needsUpdate = true;
    }
  }

  move(0, 12);
  return {
    objects: groups.map(({ mesh }) => mesh),
    paint() {
      // They take the light of the map
    },
    move: isStill ? () => {} : move,
  };
}
