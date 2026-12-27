import { DoubleSide, Group, Mesh, MeshLambertMaterial, type Vector3 } from 'three';

import { glanceAt } from '../../domain/life/greeting.ts';
import {
  benchPlace,
  type Sitter,
  sitterAt,
  sitterEyes,
  sitterTall,
} from '../../domain/life/sums.ts';
import { extendMaterial } from '../extend-material.ts';
import { loadModel } from '../load-layer.ts';
import { streetLight } from '../street-light.ts';
import { hinge } from './hinge.ts';
import type { Moving } from './moving.ts';

/** From how near somebody could tell that there is somebody. Until then, he does not travel. */
const reach = 90;
const eyes = { ...benchPlace, y: benchPlace.y + sitterEyes };
const awayFrom = ({ x, y, z }: Vector3) => Math.hypot(x - eyes.x, y - eyes.y, z - eyes.z);

/** His neck and his elbow are where `art/pieces/sums.py` left them. */
function seat(file: Group, whole: Group): (sitter: Sitter) => void {
  const skin = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  extendMaterial(skin, [streetLight]);
  whole.add(file);
  const head = hinge(file, [0, 0.5, -0.01], 'move_head');
  const elbow = hinge(file, [-0.15, 0.298, -0.01], 'move_arm');
  whole.traverse((one) => {
    if (one instanceof Mesh) one.material = skin;
    one.castShadow = true;
  });
  return ({ sweep, lift, head: looks }) => {
    elbow.rotation.set(-lift, sweep, 0);
    head.rotation.set(-looks.pitch, looks.yaw, 0, 'YXZ');
  };
}

/** Somebody on a stone bench of Frades, who does sums and looks up when somebody comes. */
export function createSitter(eye: () => Vector3, isStill: boolean, onArrival: () => void): Moving {
  const whole = new Group();
  whole.name = 'sums';
  whole.position.set(benchPlace.x, benchPlace.y, benchPlace.z);
  whole.rotation.y = benchPlace.turn;
  whole.scale.setScalar(sitterTall);
  let pose: ReturnType<typeof seat> | null = null;
  let isComing = false;

  async function come(): Promise<void> {
    isComing = true;
    try {
      pose = seat(await loadModel('sums'), whole);
      pose(sitterAt(0));
      onArrival();
    } catch (error) {
      console.warn('The map goes on without who does sums', error);
    }
  }
  return {
    objects: [whole],
    paint({ night, rain }) {
      // Nobody does sums in the dark, and paper and rain do not go together
      whole.visible = night < 0.7 && rain < 0.3;
    },
    move(_, seconds) {
      const from = eye();
      const away = awayFrom(from);
      if (!pose) {
        if (!isComing && away < reach) void come();
        return;
      }
      if (!isStill) pose(sitterAt(seconds, { glance: glanceAt(from, eyes), away }));
    },
  };
}
