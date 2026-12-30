import { DoubleSide, Group, Mesh, MeshLambertMaterial, Vector3 } from 'three';

import { idleAt, readyFrom, wingsAt } from '../../domain/life/magpie.ts';
import type { BikePose } from '../../domain/life/ride.ts';
import type { OnRoute } from '../../domain/life/route.ts';
import { extendMaterial } from '../materials/extend-material.ts';
import { streetLight } from '../materials/street-light.ts';
import { shapeOf } from './moving.ts';

/** From where she comes, and to where she goes when she has seen enough. */
const fromAfar = new Vector3(-9, 7, 6);

/** Where each part joins her: `art/lib/feathers.py` has the same numbers. */
const necks = { standing: [0.082, 0.297, 0], flying: [0.105, 0.004, 0] } as const;
const shoulder = [0.045, 0.036, 0.044] as const;
const wrist = 0.185;
/** From her feet to the middle of her body. */
const middle = 0.2;
/** How much she looks up when she leaves the ground, crouched as she was. */
const leaves = 0.24;

/** A magpie, on the ground or in the air. On the map there is one who knows the way to everywhere. */
export function createMagpie(file: Group) {
  const skin = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  extendMaterial(skin, [streetLight]);
  const partOf = (name: string) => {
    const part = new Mesh(shapeOf(file, name), skin);
    part.castShadow = true;
    return part;
  };
  const group = new Group();
  group.name = 'magpie';
  group.scale.setScalar(1.15);
  const standing = partOf('move_magpie-standing');
  const flying = partOf('move_magpie');
  flying.position.y = middle;
  const head = partOf('move_magpie-head');
  head.rotation.order = 'YZX';
  const [arm, hand] = [shapeOf(file, 'move_magpie-wing'), shapeOf(file, 'move_magpie-hand')];
  /** The one of the model is the left one, and the other one is its reflection. */
  function openWing(side: 1 | -1) {
    const wing = new Mesh(arm, skin);
    const fingers = new Mesh(hand, skin);
    wing.scale.z = side;
    wing.position.set(shoulder[0], shoulder[1], shoulder[2] * -side);
    fingers.position.z = -wrist;
    wing.add(fingers);
    flying.add(wing);
    return { wing, fingers, side };
  }
  const wings = [openWing(1), openWing(-1)];
  group.add(standing, flying);
  const aside = new Vector3();

  /** One of the two is there. Her head is always the same one. */
  function be(isFlying: boolean): void {
    standing.visible = !isFlying;
    flying.visible = isFlying;
    const [x, y, z] = isFlying ? necks.flying : necks.standing;
    (isFlying ? flying : standing).add(head);
    head.position.set(x, y, z);
  }
  function beat(seconds: number, effort = 0): void {
    const { arm: up, hand: more, folds } = wingsAt(seconds, effort);
    for (const { wing, fingers, side } of wings) {
      wing.rotation.x = side * up;
      // It is inside of the reflection: both hands do the same
      fingers.rotation.set(more, -folds, 0);
    }
  }
  be(false);

  return {
    group,
    /**
     * On her own, on the ground: she looks round, takes something from it and goes on. Until somebody calls her:
     * then she is `ready`, and she crouches before she jumps.
     */
    idle({ x, y, z, turn }: OnRoute, seconds: number, ready = 0, crouch = 0): void {
      const pose = readyFrom(idleAt(seconds), ready, crouch);
      be(false);
      const faces = turn + pose.turn;
      group.position.set(
        x + Math.cos(faces) * pose.ahead,
        y + pose.up,
        z - Math.sin(faces) * pose.ahead,
      );
      group.rotation.set(0, faces, -pose.bows, 'YZX');
      head.rotation.set(pose.roll, pose.yaw, pose.pitch);
    },
    /**
     * On her way to somewhere. `flies` goes from 0, when her feet leave the ground, to 1. `rears` is how much
     * she stands on the air, to brake.
     */
    put(
      { x, y, z, turn, climb }: OnRoute,
      seconds: number,
      { flies = 1, effort = 0, rears = 0 } = {},
    ) {
      be(true);
      const pitch = leaves + (climb * 0.7 - leaves) * flies + rears * 0.75;
      head.rotation.set(0, 0, -pitch * 0.5);
      group.position.set(x, y - middle * flies, z);
      group.rotation.set(0, turn, pitch, 'YZX');
      beat(seconds, effort);
    },
    /** Next to somebody who flies worse than her: from 0, far away, to 1, there. */
    follow({ x, y, z, turn }: BikePose, amount: number, seconds: number): void {
      group.visible = amount > 0.01;
      if (!group.visible) return;
      be(true);
      aside
        .set(0.75, 1.75 + Math.sin(seconds * 1.1) * 0.16, 0.7 + Math.sin(seconds * 0.7) * 0.2)
        .applyAxisAngle(group.up, turn)
        .addScaledVector(fromAfar, 1 - amount);
      group.position.set(x, y - middle, z).add(aside);
      group.rotation.set(0, turn, 0.06);
      // She looks at them now and then
      head.rotation.set(0, Math.max(0, Math.sin(seconds * 0.9)) * -0.7, 0);
      beat(seconds);
    },
  };
}
