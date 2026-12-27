import {
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  type Vector3,
} from 'three';

import { glanceAt, handUp } from '../../domain/life/greeting.ts';
import { marsPlace, marsTall } from '../../domain/life/neighbours.ts';
import type { Pose } from '../../domain/life/pose.ts';
import { extendMaterial } from '../extend-material.ts';
import { createFigure } from '../figure.ts';
import { streetLight } from '../street-light.ts';
import type { Moving } from './moving.ts';

/** From how near he sees somebody. */
const near = 30;

/** The other one: he lives next to the antenna, and says hello as whoever does not see many people. */
export function createMrMars(file: Group, eye: () => Vector3, isStill: boolean): Moving {
  const suit = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  extendMaterial(suit, [streetLight]);
  const glass = new MeshBasicMaterial({
    color: '#cfeef5',
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
  });
  file.traverse((one) => {
    if (one instanceof Mesh) one.material = suit;
  });
  const helmet = file.getObjectByName('move_glass');
  const figure = createFigure(file);
  for (const side of ['left', 'right'] as const) {
    const fingers = file.getObjectByName(`move_fingers-${side}`);
    if (fingers) figure.hands[side].attach(fingers);
  }
  if (helmet) {
    figure.head.attach(helmet);
    helmet.traverse((one) => {
      if (one instanceof Mesh) one.material = glass;
      one.renderOrder = 4;
    });
  }
  const whole = new Group();
  whole.name = 'mr-mars';
  whole.position.set(marsPlace.x, marsPlace.y, marsPlace.z);
  whole.rotation.y = marsPlace.turn;
  whole.scale.setScalar(marsTall);
  whole.add(file);
  file.traverse((one) => {
    one.castShadow = one !== helmet;
  });
  let since = 0;
  let turned = 0;

  function show(seconds: number, up: number): void {
    const breath = Math.sin(seconds * 1.1) * 0.03;
    const pose: Pose = {
      // There is less gravity in there: his arms do not fall to his sides
      left: [0.34 + breath, 0.12, 0.36, 0.05],
      right: [
        0.34 + breath + up * 2.05,
        0.12,
        0.36 - up * 0.16,
        0.05 + up * (-0.45 + Math.sin(seconds * 8) * 0.32),
      ],
      crouch: 0.04,
      lean: 0,
      yaw: 0,
      pitch: 0,
    };
    figure.take(pose, 0, 0);
  }
  show(0, 0);
  return {
    objects: [whole],
    paint() {
      // He takes the light of the map
    },
    move(elapsed, seconds) {
      if (isStill) return;
      const from = eye();
      const isNear = from.distanceTo(whole.position) < near;
      since = isNear ? since + elapsed : 0;
      show(seconds, handUp(since));
      const { yaw, pitch } = isNear
        ? glanceAt(from, { ...marsPlace, y: marsPlace.y + marsTall * 0.8 })
        : { yaw: Math.sin(seconds * 0.3) * 0.5, pitch: 0.12 };
      turned += (yaw - turned) * (1 - Math.exp(-elapsed * 2.6));
      whole.rotation.y = marsPlace.turn + turned * 0.55;
      figure.head.rotation.y = turned * 0.45;
      figure.head.rotation.x = -pitch * 0.7;
      // And now and then he goes up a little, as if he weighed a third
      whole.position.y = marsPlace.y + Math.max(0, Math.sin(seconds * 1.1)) * 0.03;
    },
  };
}
