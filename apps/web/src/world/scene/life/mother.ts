import { Group } from 'three';

import type { Glance } from '../../domain/life/greeting.ts';
import {
  chair,
  customerLooks,
  type Hairdresser,
  hairdresserAt,
  hairdresserTall,
  shiftAt,
  welcomes,
} from '../../domain/life/salon.ts';
import type { AtTheDoor } from './at-the-door.ts';
import { hinge } from './hinge.ts';
import { createWorker, visitorOf } from './worker.ts';

interface Scene {
  readonly her: Hairdresser | null;
  readonly customer: Glance | null;
}

/** She cuts hair on the pavement when it is fine, and waits at her door when it rains. */
export const whoCutsHair: AtTheDoor<Scene> = {
  file: 'mother',
  place: { x: 0, y: 0, z: 0, turn: 0 },
  around: chair,
  size: 1,
  assemble(parts) {
    const seat = parts.getObjectByName('move_customer');
    const face = hinge(parts, [0, 0.672, 0], 'move_customer-head');
    const sitting = new Group();
    if (seat) sitting.add(seat);
    sitting.add(face);
    sitting.position.set(chair.x, chair.y, chair.z);
    sitting.rotation.y = chair.turn;
    sitting.scale.setScalar(hairdresserTall);
    parts.parent?.add(sitting);
    const walker = createWorker(parts, hairdresserTall);
    const glasses = parts.getObjectByName('move_glasses');
    if (glasses) walker.figure.head.attach(glasses);
    const comb = walker.hold('move_comb', 'left');
    const scissors = walker.hold('move_scissors', 'right');
    scissors?.rotation.set(Math.PI * 0.86, 0, 0);
    comb?.rotation.set(Math.PI * 0.9, 0, 0);
    return ({ her, customer }, elapsed) => {
      walker.go(her, elapsed);
      sitting.visible = customer !== null;
      if (customer) face.rotation.set(-customer.pitch, customer.yaw, 0, 'YXZ');
      for (const tool of [comb, scissors]) if (tool) tool.visible = her?.hasTools ?? false;
      if (scissors) scissors.scale.x = 0.35 + (1 - (her?.snip ?? 0)) * 0.65;
    };
  },
  poseAt(seconds, eye, { hour, rain, sinceTouched }) {
    const shift = shiftAt(hour, rain);
    const her = hairdresserAt(shift, seconds);
    if (!her) return { her, customer: null };
    const visitor = visitorOf(eye, her, hairdresserTall, sinceTouched);
    return {
      her: welcomes(her, visitor, seconds),
      customer:
        shift === 'cuts'
          ? customerLooks(seconds, visitorOf(eye, { ...her, ...chair }, hairdresserTall, Infinity))
          : null,
    };
  },
  answers: {
    at: ({ her }) => her && { x: her.x, y: her.y + 0.7, z: her.z },
    radius: 0.6,
    opens: 'hairdressers',
  },
};
