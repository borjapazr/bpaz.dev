import {
  CapsuleGeometry,
  Color,
  DoubleSide,
  type Group,
  InstancedMesh,
  Mesh,
  MeshLambertMaterial,
  Object3D,
  SphereGeometry,
} from 'three';

import {
  ballOnPitch,
  pitch,
  playerOnPitch,
  silAt,
  surferAt,
  surferCount,
  teamSize,
  wheel,
} from '../../domain/life/neighbours.ts';
import { extendMaterial } from '../extend-material.ts';
import { streetLight } from '../street-light.ts';
import { type Moving, shapeOf } from './moving.ts';
import { createWake } from './water.ts';

const shirts = ['#3f86e6', '#e4513f'] as const;

/** Eighteen people as tall as a thumb, and a ball. From closer nobody looks. */
function createMatch() {
  const everybody = teamSize * 2;
  const shirt = new InstancedMesh(
    new CapsuleGeometry(0.05, 0.1, 3, 8).translate(0, 0.2, 0),
    new MeshLambertMaterial(),
    everybody,
  );
  const head = new InstancedMesh(
    new SphereGeometry(0.045, 8, 6).translate(0, 0.34, 0),
    new MeshLambertMaterial({ color: '#d9a98a' }),
    everybody,
  );
  const shorts = new InstancedMesh(
    new CapsuleGeometry(0.036, 0.07, 2, 6).translate(0, 0.07, 0),
    new MeshLambertMaterial({ color: '#2c3440' }),
    everybody,
  );
  const ball = new Mesh(new SphereGeometry(0.045, 8, 6), new MeshLambertMaterial());
  const field = new Object3D();
  field.position.set(pitch.x, pitch.y, pitch.z);
  field.rotation.y = pitch.turn;
  const team = [shirt, head, shorts];
  field.add(...team, ball);
  for (const one of team) one.frustumCulled = false;
  const colour = new Color();
  for (let index = 0; index < everybody; index++) {
    shirt.setColorAt(index, colour.set(shirts[index < teamSize ? 0 : 1]));
  }
  const place = new Object3D();
  return {
    field,
    move(seconds: number): void {
      for (let index = 0; index < everybody; index++) {
        const { x, z, turn } = playerOnPitch(index, seconds);
        place.position.set(x, Math.abs(Math.sin(seconds * 7 + index)) * 0.03, z);
        place.rotation.y = turn;
        place.updateMatrix();
        for (const one of team) one.setMatrixAt(index, place.matrix);
      }
      for (const one of team) one.instanceMatrix.needsUpdate = true;
      const at = ballOnPitch(seconds);
      ball.position.set(at.x, 0.05 + at.up, at.z);
    },
  };
}

/** Who is always busy: some of them do not even move, and the map was empty without them. */
export function createNeighbours(file: Group, isStill: boolean): Moving {
  const skin = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  extendMaterial(skin, [streetLight]);
  const [busy, mill, boat] = [
    new Mesh(shapeOf(file, 'move_busy'), skin),
    new Mesh(shapeOf(file, 'move_wheel'), skin),
    new Object3D(),
  ];
  mill.position.set(wheel.x, wheel.y, wheel.z);
  for (const one of [busy, mill]) one.castShadow = true;
  const [foam, clock] = [{ value: new Color('#e9f6f4') }, { value: 0 }];
  const wake = createWake(3.4, foam, clock);
  wake.scale.setScalar(0.5);
  boat.add(new Mesh(shapeOf(file, 'move_sil'), skin), wake);
  boat.name = 'sil';
  const surfers = new InstancedMesh(shapeOf(file, 'move_surfer'), skin, surferCount);
  surfers.name = 'surfers';
  surfers.frustumCulled = false;
  const match = createMatch();
  const place = new Object3D();
  place.rotation.order = 'YXZ';

  function show(seconds: number): void {
    mill.rotation.z = seconds * wheel.turnsPerSecond * Math.PI * 2;
    const { x, y, z, turn } = silAt(seconds);
    boat.position.set(x, y + 0.05 + Math.sin(seconds * 1.3) * 0.012, z);
    boat.rotation.y = turn;
    for (let index = 0; index < surferCount; index++) {
      const own = surferAt(index, seconds);
      place.position.set(own.x, own.y, own.z);
      place.rotation.set(own.roll, own.turn, own.pitch);
      place.updateMatrix();
      surfers.setMatrixAt(index, place.matrix);
    }
    surfers.instanceMatrix.needsUpdate = true;
    match.move(seconds);
  }
  show(0);
  wake.visible = !isStill;
  return {
    objects: [busy, mill, boat, surfers, match.field],
    paint({ night, rain, seaFoam }) {
      foam.value.copy(seaFoam);
      // Nobody plays, nor waits for a wave, under a storm
      match.field.visible = rain < 0.8;
      surfers.visible = rain < 0.8 && night < 0.6;
    },
    move(_, seconds) {
      if (isStill) return;
      clock.value = seconds;
      show(seconds);
    },
  };
}
