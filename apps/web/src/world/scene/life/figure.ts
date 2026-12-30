import { DoubleSide, Group, Mesh, MeshLambertMaterial, type Object3D, Vector4 } from 'three';

import { type Arm, body, drop, type Legs, legsOf, type Pose } from '../../domain/life/pose.ts';
import { type Extension, extendMaterial } from '../materials/extend-material.ts';
import { streetLight } from '../materials/street-light.ts';
import { hinge } from './hinge.ts';
import { shapeOf } from './moving.ts';

/** Somebody with joints: Borja and his brother have the same ones, in the same places. */
export interface Figure {
  readonly parts: Group;
  /** What turns with the neck, for who looks at somebody. */
  readonly head: Group;
  /** Where each hand is, to put something in it. */
  readonly hands: Readonly<Record<'left' | 'right', Group>>;
  /** Only for who has one. */
  wear(raincoat: boolean): void;
  /** A pose, and where each leg is in its step. */
  take(pose: Pose, stride: number, effort: number): void;
}

/** An arm that hangs from its shoulder and bends at its elbow, in short sleeves or in the raincoat. */
function createArm(parts: Group, side: 'left' | 'right') {
  const way = side === 'left' ? 1 : -1;
  const { aside, up } = body.shoulder;
  const shoulder = hinge(parts, [way * aside, up, 0], `move_arm-${side}`);
  const elbow = new Group();
  elbow.position.set(0, -body.upperArm, 0);
  shoulder.add(elbow);
  const hand = new Group();
  hand.position.set(0, -body.foreArm, 0);
  elbow.add(hand);
  const inShirt = shoulder.children.filter((one) => one !== elbow);
  const inCoat: Object3D[] = [];
  for (const [joint, name, clothes] of [
    [elbow, 'forearm', inShirt],
    [shoulder, 'sleeve', inCoat],
    [elbow, 'cuff', inCoat],
  ] as const) {
    const part = parts.getObjectByName(`move_${name}-${side}`);
    if (!part) continue;
    joint.attach(part);
    clothes.push(part);
  }
  return {
    shoulder,
    hand,
    wear(raincoat: boolean): void {
      for (const part of inShirt) part.visible = !raincoat;
      for (const part of inCoat) part.visible = raincoat;
    },
    put([away, forward, bend, inwards]: Arm): void {
      shoulder.rotation.set(-forward, 0, way * away);
      elbow.rotation.set(-bend, 0, -way * inwards);
    },
  };
}

/**
 * Both legs are one piece, modelled standing. They bend at the hip and at the knee, each one on its side
 * of the middle: the trousers stretch a bit where they meet, as trousers do.
 */
function createLegs(parts: Group) {
  /** How much each leg goes forward and how much each knee bends: left, right, left and right. */
  const joints = { value: new Vector4() };
  const walking: Extension = {
    name: 'walking-legs',
    uniforms: { joints },
    vertexHead: `uniform vec4 joints;
      vec3 swing(vec3 at, float height, float angle) {
        float c = cos(angle); float s = sin(angle); float y = at.y - height;
        return vec3(at.x, height + y * c - at.z * s, y * s + at.z * c);
      }`,
    vertexBody: `{
      bool isLeft = position.x > 0.0;
      float own = (1.0 - smoothstep(0.3, ${(body.hip + 0.04).toFixed(2)}, position.y)) * smoothstep(0.0, 0.014, abs(position.x));
      float hip = isLeft ? joints.x : joints.y;
      float knee = isLeft ? joints.z : joints.w;
      vec3 shin = swing(position, ${body.knee.toFixed(2)}, knee * (1.0 - smoothstep(0.16, 0.24, position.y)));
      transformed = swing(shin, ${body.hip.toFixed(2)}, -hip * own);
    }`,
  };
  const standing = parts.getObjectByName('move_body');
  const shape = shapeOf(parts, 'move_body');
  standing?.removeFromParent();
  const skin = new MeshLambertMaterial({ vertexColors: true, side: DoubleSide });
  extendMaterial(skin, [walking, streetLight]);
  parts.add(new Mesh(shape, skin));
  return (legs: Legs, stride: number, effort: number): void => {
    const [leftHip, leftKnee, rightHip, rightKnee] = legs;
    const [swing, ahead] = [Math.sin(stride) * 0.52 * effort, Math.cos(stride) * 0.85 * effort];
    // A knee bends while its leg goes forward
    joints.value.set(
      swing + leftHip,
      -swing + rightHip,
      Math.max(0, ahead) + leftKnee,
      Math.max(0, -ahead) + rightKnee,
    );
  };
}

export function createFigure(parts: Group): Figure {
  parts.updateWorldMatrix(true, true);
  const step = createLegs(parts);
  const head = hinge(parts, [0, body.neck, 0], 'move_head');
  const [left, right] = [createArm(parts, 'left'), createArm(parts, 'right')];
  const named = (name: string) => parts.getObjectByName(name);
  const [shirt, coat] = [named('move_shirt'), named('move_coat')];
  // From the hips up everything leans together
  const waist = new Group();
  waist.position.set(0, body.hip, 0);
  parts.add(waist);
  parts.updateWorldMatrix(true, true);
  for (const one of [shirt, coat, head, left.shoulder, right.shoulder]) if (one) waist.attach(one);
  return {
    parts,
    head,
    hands: { left: left.hand, right: right.hand },
    wear(raincoat) {
      if (!coat) return;
      coat.visible = raincoat;
      if (shirt) shirt.visible = !raincoat;
      left.wear(raincoat);
      right.wear(raincoat);
    },
    take(pose, stride, effort) {
      step(legsOf(pose), stride, effort);
      left.put(pose.left);
      right.put(pose.right);
      waist.rotation.x = pose.lean;
      parts.position.y = -drop(pose) - Math.abs(Math.sin(stride)) * 0.012 * effort;
    },
  };
}
