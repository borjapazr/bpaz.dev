import { Group, Mesh, MeshLambertMaterial } from 'three';

import { type Glance, glanceAt, handUp } from '../../domain/life/greeting.ts';
import { marsPlace, marsTall } from '../../domain/life/neighbours.ts';
import type { Pose } from '../../domain/life/pose.ts';
import { createFigure } from '../figure.ts';
import type { AtTheDoor } from './at-the-door.ts';

/** From how near he sees somebody. */
const near = 30;
const eyes = { ...marsPlace, y: marsPlace.y + marsTall * 0.8 };

interface Waiting {
  readonly seconds: number;
  readonly isNear: boolean;
  readonly looks: Glance;
}

/** The other one: he lives next to the antenna, and says hello as whoever does not see many people. */
export const mrMars: AtTheDoor<Waiting> = {
  file: 'mr-mars',
  place: marsPlace,
  size: marsTall,
  assemble(parts) {
    const helmet = parts.getObjectByName('move_glass');
    // Every glass has a bit of the sky in it, and what is behind can still be seen
    const glass = new MeshLambertMaterial({
      color: '#bfe6f2',
      emissive: '#3c5f6e',
      transparent: true,
      opacity: 0.17,
      depthWrite: false,
    });
    const body = new Group();
    const { parent } = parts;
    // A figure is put together at the origin, and it is already on the map
    parts.removeFromParent();
    const figure = createFigure(parts);
    body.add(parts);
    parent?.add(body);
    for (const side of ['left', 'right'] as const) {
      const fingers = parts.getObjectByName(`move_fingers-${side}`);
      if (fingers) figure.hands[side].attach(fingers);
    }
    if (helmet) {
      figure.head.attach(helmet);
      helmet.traverse((one) => {
        if (one instanceof Mesh) one.material = glass;
        one.renderOrder = 4;
        one.castShadow = false;
      });
    }
    let since = 0;
    let turned = 0;
    return ({ seconds, isNear, looks }, elapsed) => {
      since = isNear ? since + elapsed : 0;
      const up = handUp(since);
      const breath = Math.sin(seconds * 1.1) * 0.03;
      const pose: Pose = {
        // There is less gravity in there: his arms do not fall to his sides
        left: [0.42 + breath, 0.16, 0.42, 0.05],
        right: [
          0.42 + breath + up * 1.95,
          0.16,
          0.42 - up * 0.2,
          0.05 + up * (-0.45 + Math.sin(seconds * 8) * 0.32),
        ],
        crouch: 0.05,
        lean: 0,
        yaw: 0,
        pitch: 0,
      };
      figure.take(pose, 0, 0);
      turned += (looks.yaw - turned) * (1 - Math.exp(-elapsed * 2.6));
      body.rotation.y = turned * 0.55;
      figure.head.rotation.set(-looks.pitch * 0.7, turned * 0.45, 0, 'YXZ');
      // And now and then he goes up a little, as if he weighed a third
      body.position.y = Math.max(0, Math.sin(seconds * 1.1)) * 0.024;
    };
  },
  poseAt(seconds, eye) {
    const away = Math.hypot(eye.x - eyes.x, eye.y - eyes.y, eye.z - eyes.z);
    const isNear = away < near;
    const around = { yaw: Math.sin(seconds * 0.3) * 0.5, pitch: 0.12 };
    return { seconds, isNear, looks: isNear ? glanceAt(eye, eyes) : around };
  },
};
