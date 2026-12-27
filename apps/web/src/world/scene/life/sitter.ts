import { glanceAt } from '../../domain/life/greeting.ts';
import {
  benchPlace,
  type Sitter,
  sitterAt,
  sitterEyes,
  sitterTall,
} from '../../domain/life/sums.ts';
import type { AtTheDoor } from './at-the-door.ts';
import { hinge } from './hinge.ts';

const eyes = { ...benchPlace, y: benchPlace.y + sitterEyes };

/** Somebody on a stone bench of Frades, who does sums and looks up when somebody comes. */
export const whoDoesSums: AtTheDoor<Sitter> = {
  file: 'sums',
  place: benchPlace,
  size: sitterTall,
  // His neck and his elbow are where `art/pieces/sums.py` left them
  assemble(parts) {
    const head = hinge(parts, [0, 0.5, -0.01], 'move_head');
    const elbow = hinge(parts, [-0.15, 0.298, -0.01], 'move_arm');
    return ({ sweep, lift, head: looks }) => {
      elbow.rotation.set(-lift, sweep, 0);
      head.rotation.set(-looks.pitch, looks.yaw, 0, 'YXZ');
    };
  },
  poseAt(seconds, eye) {
    const away = Math.hypot(eye.x - eyes.x, eye.y - eyes.y, eye.z - eyes.z);
    return sitterAt(seconds, { glance: glanceAt(eye, eyes), away });
  },
  // Nobody does sums in the dark, and paper and rain do not go together
  isOut: ({ night, rain }) => night < 0.7 && rain < 0.3,
};
