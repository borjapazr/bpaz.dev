import {
  Color,
  DoubleSide,
  type Group,
  InstancedMesh,
  MeshLambertMaterial,
  Object3D,
  type Vector3,
} from 'three';

import type { Point3 } from '../../domain/camera.ts';
import { bikeAt, bikesPlace, flightTakes, parkedBikes } from '../../domain/life/flight.ts';
import { type Extension, extendMaterial } from '../extend-material.ts';
import { streetLight } from '../street-light.ts';
import { roundToy, type Toy } from '../toys.ts';
import { type Moving, shapeOf } from './moving.ts';

const size = 0.92;
const frames = ['#d8b23a', '#c4392c', '#2f6fa8', '#3f7f5a'];
const hoods = ['#c4392c', '#3f6f6a', '#e2a33a', '#5a4a8a'];
/** Lying on the grass, a bit more than flat: the handlebar holds it. */
const flat = 1.36;

/** What is white in the model has the colour of each one, and the rest has its own. */
export const ownColour: Extension = {
  name: 'own-colour',
  vertexBody: `#if defined(USE_INSTANCING_COLOR) && defined(USE_COLOR)
      float isWhite = step(0.96, min(color.r, min(color.g, color.b)));
      vColor.rgb = color.rgb * mix(vec3(1.0), instanceColor.rgb, isWhite);
    #endif`,
};

export interface Bikes extends Moving {
  readonly toys: readonly Toy[];
}

interface Options {
  readonly isStill: boolean;
  readonly onTouch: () => void;
  readonly onSound: (at: Point3) => void;
}

function createSkin(): MeshLambertMaterial {
  const material = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  extendMaterial(material, [ownColour, streetLight]);
  return material;
}

/** Four bikes on the grass. If somebody touches them, four friends take them for a ride, by air. */
export function createBikes(file: Group, { isStill, onTouch, onSound }: Options): Bikes {
  const many = (name: string, colours: readonly string[]) => {
    const mesh = new InstancedMesh(shapeOf(file, name), createSkin(), parkedBikes.length);
    mesh.frustumCulled = false;
    const paint = new Color();
    for (const index of parkedBikes.keys()) {
      mesh.setColorAt(index, paint.set(colours[index % colours.length] ?? '#fff'));
    }
    return mesh;
  };
  const machines = [many('move_bike', ['#fff']), many('move_bike-frame', frames)];
  const riders = many('move_rider', hoods);
  riders.visible = false;
  for (const mesh of machines) mesh.castShadow = true;

  const place = new Object3D();
  place.rotation.order = 'YZX';
  const person = new Object3D();
  place.add(person);
  let since = Infinity;

  function put(index: number): Vector3 {
    const home = parkedBikes[index] ?? parkedBikes[0];
    const pose = bikeAt(since, index);
    const stands = pose?.stands ?? 0;
    place.position.set(pose?.x ?? home.x, pose?.y ?? home.y, pose?.z ?? home.z);
    place.position.y += (1 - stands) * 0.06;
    place.rotation.set(
      home.falls * flat * (1 - stands) - (pose?.lean ?? 0),
      pose?.turn ?? home.turn,
      pose?.climb ?? 0,
    );
    place.scale.setScalar(size);
    person.scale.setScalar(Math.max(0.001, pose?.rider ?? 0));
    place.updateMatrixWorld(true);
    for (const mesh of machines) mesh.setMatrixAt(index, place.matrixWorld);
    riders.setMatrixAt(index, person.matrixWorld);
    return place.position;
  }

  const show = () => {
    for (const index of parkedBikes.keys()) put(index);
    for (const mesh of [...machines, riders]) mesh.instanceMatrix.needsUpdate = true;
  };
  show();

  return {
    objects: [...machines, riders],
    toys: [
      roundToy(
        () => {
          const { x, y, z } = bikeAt(since, 0) ?? bikesPlace;
          return { x, y: y + 0.3, z };
        },
        1.5,
        () => {
          onTouch();
          if (isStill || since < flightTakes) return;
          since = 0;
          riders.visible = true;
          onSound(bikesPlace);
        },
      ),
    ],
    paint() {
      // They take the light of the map
    },
    move(elapsed) {
      if (since > flightTakes) return;
      since += elapsed;
      if (since > flightTakes) riders.visible = false;
      show();
    },
  };
}
