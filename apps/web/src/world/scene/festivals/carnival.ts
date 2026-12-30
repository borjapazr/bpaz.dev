import { carnivalWay } from '@bpaz/map-data';
import { DoubleSide, Mesh, MeshLambertMaterial } from 'three';

import { createRoute } from '../../domain/life/route.ts';
import { loadModel } from '../land/load-layer.ts';
import { type Moving, shapeOf } from '../life/moving.ts';

const masks = 4;
const speed = 1.7;

/** Four masks that run round the square, with their bells, and never quite one after another. */
export async function createCarnival(): Promise<Moving> {
  const file = await loadModel('carnival');
  const material = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  const { height, path } = carnivalWay;
  const way = createRoute(
    path.flatMap(([x, z]) => [x * 100, height * 100, z * 100]),
    true,
  );
  const people = Array.from({ length: masks }, (_, mask) => {
    const person = new Mesh(shapeOf(file, `move_mask${mask}`), material);
    person.castShadow = true;
    return person;
  });
  function run(seconds: number): void {
    for (const [index, person] of people.entries()) {
      const metres =
        seconds * speed + (index * way.length) / masks + Math.sin(seconds * 0.5 + index) * 0.35;
      const { x, y, z, turn } = way.at(metres);
      const step = Math.sin(seconds * 5.2 + index);
      person.position.set(x, y + Math.abs(step) * 0.16, z);
      person.rotation.set(
        0,
        turn + Math.PI / 2 + Math.sin(seconds * 2.6 + index) * 0.5,
        step * 0.09,
      );
    }
  }
  run(0);
  return {
    objects: people,
    paint() {
      // They take the light of the map, as everybody else
    },
    move(_elapsed, seconds) {
      run(seconds);
    },
  };
}
