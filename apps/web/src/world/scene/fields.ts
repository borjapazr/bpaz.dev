import {
  Color,
  DoubleSide,
  type Group,
  InstancedMesh,
  type Matrix4,
  MeshLambertMaterial,
  Object3D,
  Vector3,
} from 'three';
import { z } from 'zod';

import { type Season, seasonOn } from '../domain/season.ts';
import { insist } from '../insist.ts';
import { worldFile } from '../world-file.ts';
import { extendMaterial } from './extend-material.ts';
import { type Moving, shapeOf } from './life/moving.ts';
import { loadModel } from './load-layer.ts';
import { roams } from './lookout.ts';
import type { Many } from './many.ts';
import { streetLight } from './street-light.ts';
import { autumnNow } from './woods.ts';

/** Six numbers for each plant: where it is, in centimetres, its width, its height and its turn. */
const plantsSchema = z.array(z.number());
const cornfieldSchema = z.object({ corn: plantsSchema, turnips: plantsSchema });

interface Plant {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly width: number;
  readonly height: number;
  readonly turn: number;
}

function read(numbers: readonly number[]): readonly Plant[] {
  const at = (plant: number, part: number) => (numbers[plant * 6 + part] ?? 0) / 100;
  return Array.from({ length: Math.floor(numbers.length / 6) }, (_, plant) => ({
    x: at(plant, 0),
    y: at(plant, 1),
    z: at(plant, 2),
    width: at(plant, 3),
    height: at(plant, 4),
    turn: at(plant, 5),
  }));
}

const parts = [
  'corn',
  'tassels',
  'cobs',
  'dry',
  'picked',
  'stubble',
  'turnips',
  'flowers',
  'vines',
  'woods',
] as const satisfies readonly (keyof Season)[];

/** From one season to another in a second and a half: who goes to another day sees it grow. */
const pace = 2.6;
const straw = new Color(1.9, 1.16, 1.7);
const white = new Color(1, 1, 1);

export interface Fields extends Moving {
  /** As they are on a day of the year. True while something is still growing. */
  readonly isGrowing: boolean;
  goTo(dayOfYear: number): void;
}

/** The leaves of the vines, which are part of a layer: in winter only the wood is left. */
function createVines(nature: Group | null, change: Many['change']): (leaves: number) => void {
  const vines = nature?.getObjectByName('season_vines');
  if (!vines) return () => {};
  let inSummer: Float32Array | null = null;
  return (leaves) => {
    const size = 0.06 + 0.94 * leaves;
    change(vines, (homes) => {
      inSummer ??= Float32Array.from(homes);
      for (let index = 0; index < homes.length; index++) {
        // Each bunch of leaves gets smaller round its own middle: that is all but its last column
        homes[index] = (inSummer[index] ?? 0) * (index % 16 < 12 ? size : 1);
      }
    });
  };
}

/** From farther than this, in metres, a plant of corn is less than a dot wide. */
const seenFrom = 95;

interface Options {
  readonly nature: Group | null;
  readonly calm: boolean;
  readonly eye: () => Vector3;
  readonly change: Many['change'];
}

/** The cornfield of Frades and the vines, as they are on that day of the year. */
export async function createFields({ nature, calm, eye, change }: Options): Promise<Fields> {
  const [file, answer] = await Promise.all([
    insist(() => loadModel('cornfield')),
    insist(() => fetch(worldFile('cornfield.json'))),
  ]);
  const { corn, turnips } = cornfieldSchema.parse(await answer.json());
  const [stalks, heads] = [read(corn), read(turnips)];
  const west = Math.min(...stalks.map(({ x }) => x)) - 0.3;
  const east = Math.max(...stalks.map(({ x }) => x)) + 0.3;
  const green = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  const plain = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  for (const material of [green, plain]) extendMaterial(material, [streetLight]);

  type Size = readonly [across: number, up: number];
  const nothing: Size = [0, 0];
  const crop = (
    name: string,
    plants: readonly Plant[],
    material: MeshLambertMaterial,
    sizeOf: (season: Season, isPicked: boolean) => Size,
  ) => {
    const mesh = new InstancedMesh(shapeOf(file, `move_${name}`), material, plants.length);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.name = name;
    return { mesh: roams(mesh), plants, sizeOf };
  };
  const crops = [
    crop('plant', stalks, green, ({ corn: tall }, isPicked) =>
      isPicked || tall === 0 ? nothing : [0.3 + 0.7 * tall, tall],
    ),
    // At the top of the plant, wherever it is by now
    crop('tassel', stalks, green, ({ corn: tall, tassels }, isPicked) =>
      isPicked || tassels < 0.02 ? nothing : [tassels, tall],
    ),
    crop('cob', stalks, plain, ({ corn: tall, cobs }, isPicked) =>
      isPicked || cobs < 0.02 ? nothing : [cobs, cobs * tall],
    ),
    crop('stubble', stalks, plain, ({ stubble }, isPicked) =>
      isPicked && stubble > 0.02 ? [stubble, stubble] : nothing,
    ),
    crop('turnip', heads, plain, ({ turnips: size }) => (size > 0.02 ? [size, size] : nothing)),
    crop('flower', heads, plain, ({ flowers }) => (flowers > 0.02 ? [flowers, flowers] : nothing)),
  ];

  const one = new Object3D();
  const matrix: Matrix4 = one.matrix;
  const dressVines = createVines(nature, change);
  const middle = new Vector3((west + east) / 2, stalks[0]?.y ?? 0, stalks[0]?.z ?? 0);
  let isNear = true;
  let now: Season = { ...seasonOn(1), turnips: 0, vines: 0, woods: 0 };
  let goal: Season | null = null;

  function show(): void {
    // They pick from one side of the field to the other
    const line = west + (east - west) * now.picked;
    for (const { mesh, plants, sizeOf } of crops) {
      let seen = 0;
      for (const plant of plants) {
        const [across, up] = sizeOf(now, plant.x <= line);
        if (up === 0) continue;
        one.position.set(plant.x, plant.y, plant.z);
        one.rotation.y = plant.turn;
        one.scale.set(across * plant.width, up * plant.height, across * plant.width);
        one.updateMatrix();
        mesh.setMatrixAt(seen++, matrix);
      }
      mesh.count = seen;
      mesh.visible = isNear && seen > 0;
      mesh.instanceMatrix.needsUpdate = true;
    }
    green.color.lerpColors(white, straw, now.dry * 0.85);
    dressVines(now.vines);
    autumnNow.value = now.woods;
  }

  return {
    objects: crops.map(({ mesh }) => mesh),
    get isGrowing() {
      return goal !== null;
    },
    goTo(dayOfYear) {
      goal = seasonOn(dayOfYear);
      if (!calm) return;
      now = goal;
      goal = null;
      show();
    },
    paint() {
      // They take the light of the map, as everything that is on the ground
    },
    move(elapsed) {
      if (eye().distanceTo(middle) < seenFrom !== isNear) {
        isNear = !isNear;
        for (const { mesh } of crops) mesh.visible = isNear && mesh.count > 0;
      }
      if (!goal) return;
      const amount = 1 - Math.exp(-elapsed * pace);
      const to = goal;
      const next = { ...now };
      let left = 0;
      for (const name of parts) {
        next[name] += (to[name] - next[name]) * amount;
        left = Math.max(left, Math.abs(to[name] - next[name]));
      }
      if (left < 0.004) goal = null;
      now = left < 0.004 ? to : next;
      show();
    },
  };
}
