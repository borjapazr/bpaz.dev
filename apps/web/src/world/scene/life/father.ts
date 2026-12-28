import {
  answers,
  weldsFrom,
  type Work,
  type Worker,
  workAt,
  workerAt,
  workerTall,
} from '../../domain/life/shed.ts';
import type { AtTheDoor } from './at-the-door.ts';
import { hinge } from './hinge.ts';
import { createWorker, visitorOf } from './worker.ts';

/** He welds, sweeps and carries, and each thing has its hour. See `domain/life/shed.ts`. */
export const whoWelds: AtTheDoor<Worker | null> = {
  file: 'father',
  // He walks: his file is already where the map is
  place: { x: 0, y: 0, z: 0, turn: 0 },
  around: weldsFrom,
  size: 1,
  assemble(parts) {
    const walker = createWorker(parts, workerTall);
    const apron = parts.getObjectByName('move_apron');
    const shirt = parts.getObjectByName('move_shirt');
    if (apron) shirt?.parent?.attach(apron);
    // On its hinge over the ears: down to weld, and up to see
    const mask = hinge(parts, [0, 0.842, 0], 'move_mask');
    walker.figure.head.attach(mask);
    const things = {
      torch: walker.hold('move_torch', 'right'),
      bucket: walker.hold('move_bucket', 'right'),
      broom: walker.hold('move_broom', 'left'),
    };
    let lifted = 1;
    return (worker, elapsed) => {
      walker.go(worker, elapsed);
      if (!worker) return;
      lifted += (worker.mask - lifted) * (1 - Math.exp(-elapsed * 8));
      mask.rotation.x = -lifted * 1.32;
      mask.visible = worker.holds === 'torch';
      if (apron) apron.visible = worker.holds === 'torch';
      for (const [name, thing] of Object.entries(things)) {
        if (thing) thing.visible = name === worker.holds;
      }
      // A bucket always hangs, whatever the arm does
      const { right } = worker.pose;
      things.bucket?.rotation.set(right[1] + right[2] - worker.pose.lean, 0, -right[0]);
    };
  },
  poseAt(seconds, eye, { hour, rain, sinceTouched }) {
    const work: Work = workAt(hour, rain);
    const worker = workerAt(work, seconds);
    return worker && answers(worker, visitorOf(eye, worker, workerTall, sinceTouched), seconds);
  },
  answers: {
    at: (worker) => worker && { x: worker.x, y: worker.y + 0.7, z: worker.z },
    radius: 0.62,
    opens: 'farm',
  },
};
