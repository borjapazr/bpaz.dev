import { type Glance, glanceAt } from '../../domain/life/greeting.ts';
import {
  chewingAt,
  flickAt,
  interestOf,
  milkerEyes,
  milkerPlace,
  tailAt,
} from '../../domain/life/milker.ts';
import type { AtTheDoor } from './at-the-door.ts';
import { hinge } from './hinge.ts';

const { x, y, z, turn, size } = milkerPlace;
const eyes = {
  x: x + Math.sin(turn) * milkerEyes.ahead * size,
  y: y + milkerEyes.up * size,
  z: z + Math.cos(turn) * milkerEyes.ahead * size,
  turn,
};

interface Chewing {
  readonly seconds: number;
  readonly looks: Glance;
}

/** She chews, moves her ears and looks at who comes, without any hurry. */
export const cowAtTheDoor: AtTheDoor<Chewing> = {
  file: 'milker',
  place: milkerPlace,
  size,
  // As `art/pieces/milker.py` left them
  assemble(parts) {
    const head = hinge(parts, [0, 0.68, 0.33], 'move_head');
    const jaw = hinge(parts, [0, 0.775, 0.655], 'move_jaw');
    const ears = [
      hinge(parts, [-0.07, 0.868, 0.605], 'move_ear-right'),
      hinge(parts, [0.07, 0.868, 0.605], 'move_ear-left'),
    ] as const;
    for (const one of [jaw, ...ears]) head.attach(one);
    const tail = hinge(parts, [0, 0.755, -0.565], 'move_tail');
    let [yaw, pitch] = [0, 0];
    return ({ seconds, looks }, elapsed) => {
      const amount = 1 - Math.exp(-elapsed * 1.6);
      yaw += (looks.yaw - yaw) * amount;
      pitch += (looks.pitch - pitch) * amount;
      head.rotation.set(-pitch + Math.sin(seconds * 1.1) * 0.012, yaw, 0, 'YXZ');
      const { open, aside } = chewingAt(seconds);
      jaw.rotation.set(open, aside, 0);
      ears[0].rotation.set(0, flickAt(seconds, 0) * 0.5, 0.1);
      ears[1].rotation.set(0, flickAt(seconds, 1) * 0.5, -0.1);
      tail.rotation.z = tailAt(seconds);
    };
  },
  poseAt(seconds, eye) {
    const away = Math.hypot(eye.x - eyes.x, eye.y - eyes.y, eye.z - eyes.z);
    return { seconds, looks: interestOf(seconds, glanceAt(eye, eyes), away) };
  },
};
