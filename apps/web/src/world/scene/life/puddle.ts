import {
  CircleGeometry,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  RingGeometry,
  SphereGeometry,
} from 'three';

import { dropAt, drops, puddle, splashAge } from '../../domain/life/puddles.ts';
import { roams } from '../camera/lookout.ts';

/** Some water on the paving, and what comes out of it when somebody falls with both feet. */
export function createPuddle() {
  const water = new Mesh(
    new CircleGeometry(puddle.wide, 26).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({
      color: '#7f97a8',
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    }),
  );
  water.scale.set(1.15, 1, 0.82);
  const ring = new Mesh(
    new RingGeometry(0.9, 1, 28).rotateX(-Math.PI / 2),
    new MeshBasicMaterial({ color: '#e8f3f8', transparent: true, depthWrite: false }),
  );
  ring.position.y = 0.006;
  const splash = new InstancedMesh(
    new SphereGeometry(0.021, 6, 5),
    new MeshBasicMaterial({ color: '#e6f2f8', transparent: true, opacity: 0.8 }),
    drops,
  );
  roams(splash);
  const whole = new Group();
  whole.name = 'puddle';
  whole.position.set(puddle.x, puddle.y + 0.012, puddle.z);
  whole.add(water, ring, splash);
  const place = new Object3D();
  return {
    whole,
    move(seconds: number): void {
      const age = splashAge(seconds);
      splash.visible = age !== null;
      ring.visible = age !== null;
      if (age === null) return;
      ring.scale.setScalar(0.12 + age * 0.85);
      ring.material.opacity = 0.7 * (1 - age / 0.62);
      for (let index = 0; index < drops; index++) {
        const { x, y, z, size } = dropAt(index, age);
        place.position.set(x, y, z);
        place.scale.setScalar(size);
        place.updateMatrix();
        splash.setMatrixAt(index, place.matrix);
      }
      splash.instanceMatrix.needsUpdate = true;
    },
  };
}
