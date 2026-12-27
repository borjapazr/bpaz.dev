import {
  BufferAttribute,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  type Group,
  InstancedMesh,
  Mesh,
  MeshLambertMaterial,
  Object3D,
  Vector4,
} from 'three';

import { createRoute } from '../../domain/life/route.ts';
import { paceIn, strollAt } from '../../domain/life/stroll.ts';
import { type Extension, extendMaterial } from '../extend-material.ts';
import type { Mood } from '../moods.ts';
import { streetLight } from '../street-light.ts';
import { type Moving, shapeOf } from './moving.ts';
import type { Routes } from './routes.ts';
import { createShade } from './shade.ts';

/** They are modelled a bit smaller than the houses ask for. */
const size = 1.18;
const umbrellas = ['#8a2b1f', '#20262c', '#1f6f5c', '#23466a'];
/** With this much rain, the umbrellas open. */
const rainy = 0.3;

/** What each part turns round, and how much of the stride it takes: the arms go against the legs. */
const parts = [
  { name: 'body', joint: [0, 0, 0], share: 0 },
  { name: 'leg', joint: [-0.046, 0.365, 0], share: 1 },
  { name: 'leg', joint: [0.046, 0.365, 0], share: -1 },
  { name: 'arm-left', joint: [-0.1, 0.585, 0], share: -0.9 },
  { name: 'arm-right', joint: [0.1, 0.585, 0], share: 0.9 },
] as const;

/** With which hand each one holds the umbrella: the one that has no basket. */
const handOf = (file: Group, who: number): 'arm-left' | 'arm-right' =>
  file.getObjectByName(`move_arm-right-${who + 1}`) ? 'arm-right' : 'arm-left';
/** Added to the share of the arm that holds it, so that the shader knows. */
const holds = 10;
/** Where that hand is when it is up, once they have their size. */
const hand = { aside: 0.118, ahead: 0.31 } as const;

/** All of them in one shape: each point knows whose it is and round which joint it turns. */
function gather(file: Group, count: number): BufferGeometry {
  const position: number[] = [];
  const normal: number[] = [];
  const color: number[] = [];
  const joints: number[] = [];
  const owners: number[] = [];
  const corners: number[] = [];
  for (let who = 0; who < count; who++) {
    for (const { name, joint, share } of parts) {
      const part = `move_${name}-${who + 1}`;
      // Whoever carries a basket has that arm still, and it goes with the body
      if (!file.getObjectByName(part)) continue;
      const shape = shapeOf(file, part);
      const [points, looks, paint] = ['position', 'normal', 'color'].map((attribute) =>
        shape.getAttribute(attribute),
      );
      const first = position.length / 3;
      const own = points?.count ?? 0;
      for (let index = 0; index < own; index++) {
        position.push(
          (points?.getX(index) ?? 0) + joint[0],
          (points?.getY(index) ?? 0) + joint[1],
          (points?.getZ(index) ?? 0) + joint[2],
        );
        normal.push(looks?.getX(index) ?? 0, looks?.getY(index) ?? 1, looks?.getZ(index) ?? 0);
        color.push(paint?.getX(index) ?? 1, paint?.getY(index) ?? 1, paint?.getZ(index) ?? 1);
        joints.push(...joint, share + (name === handOf(file, who) ? holds : 0));
        owners.push(who);
      }
      const order = shape.index;
      for (let index = 0; index < (order?.count ?? own); index++) {
        corners.push(first + (order?.getX(index) ?? index));
      }
    }
  }
  const all = new BufferGeometry();
  const give = (name: string, values: readonly number[], each: number) => {
    all.setAttribute(name, new BufferAttribute(new Float32Array(values), each));
  };
  give('position', position, 3);
  give('normal', normal, 3);
  give('color', color, 3);
  give('joint', joints, 4);
  give('owner', owners, 1);
  all.setIndex(corners);
  return all;
}

/** Moves legs and arms, turns each one to where they go and takes them there. */
function walking(
  places: readonly Vector4[],
  strides: Float32Array,
  open: { value: number },
): Extension {
  const count = places.length;
  return {
    name: 'walking',
    uniforms: { places: { value: places }, strides: { value: strides }, open },
    vertexHead: `attribute vec4 joint; attribute float owner;
      uniform vec4 places[${count}]; uniform float strides[${count}]; uniform float open;
      vec3 bend(vec3 at, float angle) {
        float c = cos(angle);
        float s = sin(angle);
        return vec3(at.x, at.y * c - at.z * s, at.y * s + at.z * c);
      }
      vec3 face(vec3 at, float turn) {
        float c = cos(turn);
        float s = sin(turn);
        return vec3(at.x * c + at.z * s, at.y, at.z * c - at.x * s);
      }`,
    vertexBody: `{
      int own = int(owner + 0.5);
      float isUp = step(5.0, joint.w);
      float angle = mix(strides[own] * (joint.w - isUp * ${holds.toFixed(1)}), -1.8, isUp * open);
      vec4 place = places[own];
      vec3 bent = joint.xyz + bend(position - joint.xyz, angle);
      transformed = face(bent, place.w) * ${size.toFixed(2)} + place.xyz;
      vNormal = normalize(normalMatrix * face(bend(normal, angle), place.w));
    }`,
  };
}

/** Neighbours who walk: on the promenade, in the squares and along the road of Frades. */
export function createWalkers(file: Group, { people }: Routes): Moving {
  const places = people.map(() => new Vector4());
  const strides = new Float32Array(people.length);
  const open = { value: 0 };
  const skin = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  extendMaterial(skin, [walking(places, strides, open), streetLight]);
  const crowd = new Mesh(gather(file, people.length), skin);
  crowd.frustumCulled = false;
  const shade = createShade(people.length, 0.5, 0.5);
  const cloth = new InstancedMesh(
    new ConeGeometry(0.44, 0.2, 10, 1, true).translate(0, 1.36, 0),
    new MeshLambertMaterial({ side: DoubleSide }),
    people.length,
  );
  const stick = new InstancedMesh(
    new CylinderGeometry(0.012, 0.012, 0.78, 5).translate(0, 1.02, 0),
    new MeshLambertMaterial({ color: '#222' }),
    people.length,
  );
  const colour = new Color();
  for (const index of people.keys()) {
    cloth.setColorAt(index, colour.set(umbrellas[index % umbrellas.length] ?? '#20262c'));
  }
  for (const one of [cloth, stick]) {
    one.frustumCulled = false;
    one.visible = false;
  }
  const neighbours = people.map(({ speed, points }, index) => {
    const way = createRoute(points, true);
    const side = handOf(file, index) === 'arm-right' ? 1 : -1;
    return { way, speed, side, metres: way.length * ((index * 0.618 + 0.1) % 1) };
  });
  const stand = new Object3D();
  let rain = 0;

  return {
    objects: [crowd, shade, cloth, stick],
    paint(mood: Mood) {
      ({ rain } = mood);
      open.value = rain > rainy ? 1 : 0;
      cloth.visible = rain > rainy;
      stick.visible = rain > rainy;
    },
    move(elapsed) {
      for (const [index, one] of neighbours.entries()) {
        one.metres += paceIn(rain, one.speed) * elapsed;
        const { x, y, z, turn } = one.way.at(one.metres);
        const { swing, rise } = strollAt(one.metres);
        // The way says where the front of a car goes, and people look out of their side of it
        const looks = turn + Math.PI / 2;
        places[index]?.set(x, y + 0.02 + rise, z, looks);
        strides[index] = swing;
        stand.position.set(x, y + 0.02, z);
        stand.rotation.y = looks;
        stand.updateMatrix();
        shade.setMatrixAt(index, stand.matrix);
        // The umbrella goes where the hand is
        stand.translateX(one.side * hand.aside).translateZ(hand.ahead);
        stand.updateMatrix();
        for (const each of [cloth, stick]) each.setMatrixAt(index, stand.matrix);
      }
      for (const each of [shade, cloth, stick]) each.instanceMatrix.needsUpdate = true;
    },
  };
}
